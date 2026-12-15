import { posix } from "node:path"
import { gzipSync } from "node:zlib"
import { runMain } from "@effect/platform-bun/BunRuntime"
import { layer as BunServicesLayer } from "@effect/platform-bun/BunServices"
import {
	Config,
	Console,
	Effect,
	FileSystem,
	Option,
	Path,
	Predicate,
	Schema,
	Array as Arr,
	String as Str,
} from "effect"
import { parseSync } from "vite-plus"

/** Where `vp build` writes the client and the Worker. */
const OUTPUT_DIR = ".cloudflare/output/v1/workers/default"

/** Chunks the browser loads only when a reader opens what they draw. */
const LAZY_CHUNKS = [
	"search-popup",
	"search-items",
	"mobile-menu",
	"form-dialog",
	"feedback-form",
	"contact-form",
	"newsletter-forms",
	"map-drawer",
	"map-search-popup",
	"settings-panel",
]

/** The client entry, which `index.html` names. Every other root is a chunk loaded on demand. */
const ENTRY = "entry"

/** No root may reach one of its lazy chunks through static imports. */
const BOUNDARIES = [
	{ name: "Entry loads no lazy chunk", root: ENTRY, lazy: LAZY_CHUNKS },
	{ name: "Home page loads no lazy chunk", root: "home", lazy: LAZY_CHUNKS },
	{ name: "Search popup loads no search items", root: "search-popup", lazy: ["search-items"] },
	{
		name: "Map page loads no drawer, search or settings",
		root: "map",
		lazy: ["map-drawer", "map-search-popup", "settings-panel"],
	},
]

/** CSS that makes the browser recheck styles on every change below it. */
const SLOW_SELECTORS = [":last-child *", ":has([data-load"]

/**
 * The body of `Cookies.parseHeader` from `effect/http`, as minified. The minifier renames the
 * function, so its name never reaches the client even when its code does.
 */
const COOKIE_PARSER = /charCodeAt\(0\)===34&&\(\w+=\w+\.slice\(1,-1\)\.trim\(\)\)/

export interface Budgets {
	readonly entry: number
	readonly mapPage: number
	readonly css: number
	readonly worker: number
}

/** Gzip ceilings in bytes, about 13% above the sizes measured on 2026-12-15. */
export const BUDGETS: Budgets = {
	entry: 277_000,
	mapPage: 64_000,
	css: 35_000,
	worker: 3_050_000,
}

export interface BuildOutput {
	readonly indexHtml: string
	/** The client's built files under `assets/`, keyed by their path from the client root. */
	readonly client: ReadonlyMap<string, string>
	readonly worker: ReadonlyArray<string>
}

export interface Chunk {
	readonly imports: ReadonlyArray<string>
	readonly dynamicImports: ReadonlyArray<string>
}

/** Each client chunk by its path from the client root. */
export type ChunkGraph = ReadonlyMap<string, Chunk>

export interface Invariant {
	readonly name: string
	readonly problems: ReadonlyArray<string>
}

export interface Size {
	readonly name: string
	readonly bytes: number
	readonly budget: number
}

export interface BundleReport {
	readonly invariants: ReadonlyArray<Invariant>
	readonly sizes: ReadonlyArray<Size>
}

export class BundleCheckError extends Schema.TaggedError<
	BundleCheckError,
	{ readonly brand: unique symbol }
>()("BundleCheckError", {
	message: Schema.String,
}) {}

const QUOTED = /^(["'`])([^"'`$]*)\1$/

/** The chunks one built file imports, resolved against its own path. Bare specifiers are skipped. */
export const parseChunk = (file: string, source: string): Chunk => {
	const { module, errors } = parseSync(file, source)

	if (Arr.isReadonlyArrayNonEmpty(errors)) {
		throw new Error(`${file} does not parse: ${errors[0].message}`)
	}

	const resolve = (specifiers: ReadonlyArray<string | undefined>) =>
		Arr.flatMap(specifiers, specifier =>
			Predicate.isNotUndefined(specifier) && Str.startsWith(".")(specifier)
				? [posix.join(posix.dirname(file), specifier)]
				: [],
		)

	return {
		imports: resolve([
			...Arr.map(module.staticImports, entry => entry.moduleRequest.value),
			...Arr.flatMap(module.staticExports, entry =>
				Arr.map(entry.entries, exported => exported.moduleRequest?.value),
			),
		]),
		dynamicImports: resolve(
			Arr.map(
				module.dynamicImports,
				({ moduleRequest }) =>
					QUOTED.exec(Str.slice(moduleRequest.start, moduleRequest.end)(source))?.[2],
			),
		),
	}
}

/** Every chunk `root` loads before it runs, each mapped to the chunk that imports it. */
export const staticClosure = (graph: ChunkGraph, root: string) => {
	const importers = new Map<string, string | undefined>([[root, undefined]])
	const queue = [root]

	for (const file of queue) {
		for (const imported of graph.get(file)?.imports ?? []) {
			if (importers.has(imported)) continue

			importers.set(imported, file)
			queue.push(imported)
		}
	}

	return importers
}

const importChain = (importers: ReadonlyMap<string, string | undefined>, file: string) => {
	const chain = [file]

	for (
		let importer = importers.get(file);
		Predicate.isNotUndefined(importer);
		importer = importers.get(importer)
	) {
		chain.unshift(importer)
	}

	return Arr.join(chain, " → ")
}

const gzipBytes = (source: string) => gzipSync(source).byteLength

const totalGzipBytes = (sources: Iterable<string>) =>
	Arr.reduce(sources, 0, (total, source) => total + gzipBytes(source))

/** The entry script `index.html` loads, as a path from the client root. */
const entryOf = (indexHtml: string) =>
	/<script\b[^>]*\btype="module"[^>]*\bsrc="\/([^"]+)"/.exec(indexHtml)?.[1]

/**
 * The chunk Vite named `name`. When names collide, as a page and an icon both called `map` do, the
 * one a dynamic import loads is the page.
 */
const findChunk = (graph: ChunkGraph, name: string) => {
	const pattern = new RegExp(`^assets/${name}-[\\w-]{8}\\.js$`)
	const found = Arr.filter(Arr.fromIterable(graph.keys()), file => pattern.test(file))

	if (found.length < 2) return found

	const targets = new Set(
		Arr.flatMap(Arr.fromIterable(graph.values()), chunk => chunk.dynamicImports),
	)

	return Arr.filter(found, file => targets.has(file))
}

export const checkBundle = (output: BuildOutput, budgets: Budgets = BUDGETS): BundleReport => {
	const files = Arr.fromIterable(output.client)

	const graph: ChunkGraph = new Map(
		Arr.flatMap(files, ([file, source]) =>
			Str.endsWith(".js")(file) ? [[file, parseChunk(file, source)] as const] : [],
		),
	)

	const stylesheets = Arr.filter(files, ([file]) => Str.endsWith(".css")(file))
	const sourceOf = (file: string) => output.client.get(file) ?? ""
	const entry = entryOf(output.indexHtml)
	const roots = new Map<string, string>()
	const missing: string[] = []

	if (Predicate.isNotUndefined(entry) && graph.has(entry)) roots.set(ENTRY, entry)
	else missing.push("index.html loads no built module")

	for (const name of new Set([...LAZY_CHUNKS, ...Arr.map(BOUNDARIES, boundary => boundary.root)])) {
		if (name === ENTRY) continue

		const found = findChunk(graph, name)

		if (found.length === 1) roots.set(name, found[0]!)
		else if (found.length === 0) {
			missing.push(`no chunk named "${name}": a static import may have merged it into its importer`)
		} else missing.push(`several chunks match "${name}": ${Arr.join(found, ", ")}`)
	}

	const closureOf = (name: string) => {
		const root = roots.get(name)

		return Predicate.isNotUndefined(root)
			? staticClosure(graph, root)
			: new Map<string, string | undefined>()
	}

	const boundaries = Arr.map(BOUNDARIES, ({ name, root, lazy }) => {
		const importers = closureOf(root)

		return {
			name,
			problems: Arr.flatMap(lazy, lazyName => {
				const chunk = roots.get(lazyName)

				return Predicate.isNotUndefined(chunk) && importers.has(chunk)
					? [importChain(importers, chunk)]
					: []
			}),
		}
	})

	const css = Arr.join(
		Arr.map(stylesheets, ([, source]) => source),
		"\n",
	)

	const entryClosure = closureOf(ENTRY)

	const mapPageOnly = Arr.filter(
		Arr.fromIterable(closureOf("map").keys()),
		file => !entryClosure.has(file),
	)

	return {
		invariants: [
			{ name: "Every lazy chunk and page exists", problems: missing },
			...boundaries,
			{
				name: "One client stylesheet",
				problems:
					stylesheets.length === 1
						? []
						: [
								`${stylesheets.length} stylesheets: ${Arr.join(
									Arr.map(stylesheets, ([file]) => file),
									", ",
								)}`,
							],
			},
			...Arr.map(SLOW_SELECTORS, selector => {
				const count = Str.split(selector)(css).length - 1

				return {
					name: `No \`${selector}\` in client CSS`,
					problems: count === 0 ? [] : [`${count} occurrence(s)`],
				}
			}),
			{
				name: "No server cookie parser in client",
				problems: Arr.flatMap(Arr.fromIterable(graph.keys()), file =>
					COOKIE_PARSER.test(sourceOf(file)) ? [`Cookies.parseHeader in ${file}`] : [],
				),
			},
		],
		sizes: [
			{
				name: "Client entry closure",
				bytes: totalGzipBytes(Arr.map(Arr.fromIterable(entryClosure.keys()), sourceOf)),
				budget: budgets.entry,
			},
			{
				name: "Map page beyond entry",
				bytes: totalGzipBytes(Arr.map(mapPageOnly, sourceOf)),
				budget: budgets.mapPage,
			},
			{
				name: "Client stylesheet",
				bytes: totalGzipBytes(Arr.map(stylesheets, ([, source]) => source)),
				budget: budgets.css,
			},
			{ name: "Worker JS", bytes: totalGzipBytes(output.worker), budget: budgets.worker },
		],
	}
}

export const isPassing = (report: BundleReport) =>
	Arr.every(report.invariants, invariant => invariant.problems.length === 0) &&
	Arr.every(report.sizes, size => size.bytes <= size.budget)

const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`

export const renderReport = (report: BundleReport) =>
	Arr.join(
		[
			`## Bundle check: ${isPassing(report) ? "passed" : "failed"}`,
			"",
			"| Invariant | Result |",
			"| --- | --- |",
			...Arr.map(
				report.invariants,
				({ name, problems }) =>
					`| ${name} | ${problems.length === 0 ? "✅" : `❌ ${Arr.join(problems, "<br>")}`} |`,
			),
			"",
			"| Gzip size | Actual | Budget | Used |",
			"| --- | ---: | ---: | ---: |",
			...Arr.map(
				report.sizes,
				({ name, bytes, budget }) =>
					`| ${name} | ${kilobytes(bytes)} | ${kilobytes(budget)} | ${bytes <= budget ? "" : "❌ "}${Math.round((bytes / budget) * 100)}% |`,
			),
		],
		"\n",
	)

const readFiles = Effect.fn("readFiles")(function* (root: string, pattern: string) {
	const fs = yield* FileSystem.FileSystem
	const path = yield* Path.Path
	const files = yield* fs.glob(pattern, { root })

	return yield* Effect.forEach(
		files,
		file =>
			fs.readFileString(path.join(root, file)).pipe(Effect.map(source => [file, source] as const)),
		{ concurrency: "unbounded" },
	)
})

export const runBundleCheck = Effect.fn("runBundleCheck")(function* (cwd: string) {
	const fs = yield* FileSystem.FileSystem
	const path = yield* Path.Path
	const clientDir = path.join(cwd, OUTPUT_DIR, "assets")
	const indexPath = path.join(clientDir, "index.html")

	if (!(yield* fs.exists(indexPath))) {
		return yield* BundleCheckError.make({
			message: `${indexPath} is missing. Run \`vp build\` first.`,
		})
	}

	const client = yield* readFiles(clientDir, "assets/*.{js,css}")
	const worker = yield* readFiles(path.join(cwd, OUTPUT_DIR, "bundle"), "**/*.js")

	const report = checkBundle({
		indexHtml: yield* fs.readFileString(indexPath),
		client: new Map(client),
		worker: Arr.map(worker, ([, source]) => source),
	})

	const markdown = renderReport(report)

	yield* Console.log(markdown)

	const summary = yield* Config.String("GITHUB_STEP_SUMMARY").pipe(Config.option)

	if (Option.isSome(summary)) {
		yield* fs.writeFileString(summary.value, `${markdown}\n`, { flag: "a" })
	}

	if (!isPassing(report)) {
		return yield* BundleCheckError.make({ message: "The bundle check failed." })
	}
})

if (import.meta.main) {
	runBundleCheck(process.cwd()).pipe(Effect.provide(BunServicesLayer), runMain)
}
