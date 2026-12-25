import { execFileSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { posix } from "node:path"
import { runMain } from "@effect/platform-bun/BunRuntime"
import { Array as Arr, Console, Effect, Option, Predicate, String as Str } from "effect"
import { parseSync } from "vite-plus"
import { AppRoute } from "@/routes"
import { findContent } from "@/routing/find-content"
import { Lookup } from "@/routing/lookup"
import { modulesOf } from "@/server/page-code"

// Picks the tests a pull request needs from the files it changes. A file it can't place runs them all.

/** Where the site starts. It loads each page on demand, so code behind a page ends there. */
const APP = "src/App.ts"

/** What compiles guides. The tests get its output from a Vite plugin, so Vitest sees no import of it. */
const GUIDE_COMPILER = "src/guides/compile.ts"

/** Files that are neither in the site nor read by a test. */
const UNTESTED = [
	/^\.(agents|vscode|zed)\//,
	/^\.github\/(FUNDING\.yml|workflows\/update-last-modified\.yml)$/,
	/^[^/]+\.md$/,
	/^\.gitignore$/,
]

/** Files the browser tests can't notice. The other jobs check them. */
const UNSEEN_BY_E2E = [
	...UNTESTED,
	/^tests\/(?!e2e\/)/,
	/^scripts\//,
	/^tools\/oxlint\//,
	/^vitest\.(browser\.)?setup\.ts$/,
	// Only dates, which a bot commits with every edited guide.
	/^src\/data\/last-modified\.json$/,
]

const UNSEEN_BY_UNIT = [...UNTESTED, /^tests\/e2e\//, /^playwright\.config\.ts$/]

/** Code whose every use is an import, so Vitest finds the tests it affects. */
const IMPORTED_CODE = /^(src|scripts|tests)\/.*\.tsx?$/

const SPEC = /^tests\/e2e\/[^/]+\.spec\.ts$/

const matches = (patterns: ReadonlyArray<RegExp>) => (file: string) =>
	Arr.some(patterns, pattern => pattern.test(file))

/** The files that import each file. */
export type Importers = ReadonlyMap<string, ReadonlySet<string>>

/** A browser test, and the pages and guides it opens, as paths from the project root. */
export interface Spec {
	readonly file: string
	readonly modules: ReadonlySet<string>
}

export interface Site {
	readonly importers: Importers
	/** The modules `App.ts` loads as pages. */
	readonly pages: ReadonlySet<string>
	readonly specs: ReadonlyArray<Spec>
}

export interface Selection {
	readonly unit: "all" | "changed" | "none"
	readonly e2e: "all" | "none" | ReadonlyArray<string>
}

const QUOTED = /^(["'`])([^"'`$]*)\1$/

/** What a module imports when it runs, so no types. */
export const importsOf = (file: string, source: string): ReadonlyArray<string> => {
	const { module } = parseSync(file, source)

	const isErased = (entries: ReadonlyArray<{ readonly isType: boolean }>) =>
		entries.length > 0 && Arr.every(entries, ({ isType }) => isType)

	return [
		...Arr.flatMap(module.staticImports, ({ entries, moduleRequest }) =>
			isErased(entries) ? [] : [moduleRequest.value],
		),
		...Arr.flatMap(module.staticExports, ({ entries }) =>
			Arr.flatMap(entries, ({ isType, moduleRequest }) =>
				isType || Predicate.isNullish(moduleRequest) ? [] : [moduleRequest.value],
			),
		),
		...Arr.flatMap(module.dynamicImports, ({ moduleRequest }) => {
			const literal = QUOTED.exec(Str.slice(moduleRequest.start, moduleRequest.end)(source))?.[2]

			return literal === undefined ? [] : [literal]
		}),
	]
}

export const importersOf = (sources: ReadonlyMap<string, string>): Importers => {
	const importers = new Map<string, Set<string>>()

	for (const [file, source] of sources) {
		if (!/\.tsx?$/.test(file)) continue

		for (const specifier of importsOf(file, source)) {
			const path = Str.startsWith("@/")(specifier)
				? `src/${Str.slice(2)(specifier)}`
				: posix.join(posix.dirname(file), specifier)

			const imported = Arr.findFirst(
				[path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`],
				path => sources.has(path),
			)

			if (Option.isNone(imported)) continue

			const known = importers.get(imported.value) ?? new Set()
			importers.set(imported.value, known.add(file))
		}
	}

	return importers
}

/** Everything that runs `file`, itself included. `App.ts` counts only for code outside its pages. */
const dependentsOf = ({ importers, pages }: Site, file: string) => {
	const dependents = new Set([file])

	for (const dependent of dependents)
		for (const importer of importers.get(dependent) ?? [])
			if (importer !== APP || !pages.has(dependent)) dependents.add(importer)

	return dependents
}

/** The browser tests one changed file needs, or none if it can reach every page. */
const specsFor = (site: Site, file: string): Option.Option<ReadonlyArray<string>> => {
	if (SPEC.test(file)) return Option.some([file])

	const dependents = dependentsOf(site, file)

	const isBehindPages = Arr.every(
		Arr.fromIterable(dependents),
		dependent =>
			site.pages.has(dependent) ||
			/^src\/content\/.+\.md$/.test(dependent) ||
			(site.importers.get(dependent)?.size ?? 0) > 0,
	)

	if (!isBehindPages || dependents.has(APP)) return Option.none()

	return Option.some(
		Arr.flatMap(site.specs, spec =>
			Arr.some(Arr.fromIterable(spec.modules), module => dependents.has(module)) ? [spec.file] : [],
		),
	)
}

const selectE2E = (site: Site, changed: ReadonlyArray<string>): Selection["e2e"] => {
	const seen = Arr.filter(changed, file => !matches(UNSEEN_BY_E2E)(file))

	return Option.match(Option.all(Arr.map(seen, file => specsFor(site, file))), {
		onNone: () => "all" as const,
		onSome: specs => {
			const files = Arr.dedupe(Arr.flatten(specs)).sort()

			return files.length === 0 ? "none" : files
		},
	})
}

const selectUnit = (site: Site, changed: ReadonlyArray<string>): Selection["unit"] => {
	const seen = Arr.filter(changed, file => !matches(UNSEEN_BY_UNIT)(file))

	if (seen.length === 0) return "none"

	return Arr.every(
		seen,
		file => IMPORTED_CODE.test(file) && !dependentsOf(site, file).has(GUIDE_COMPILER),
	)
		? "changed"
		: "all"
}

export const selectTests = (site: Site, changed: ReadonlyArray<string>): Selection => ({
	unit: selectUnit(site, changed),
	e2e: selectE2E(site, changed),
})

/** The addresses a browser test names, wherever they sit in it. */
export const addressesIn = (source: string) =>
	Arr.dedupe(
		Arr.map([...Str.matchAll(/["'`](\/[^"'`$\s]*)["'`]/g)(source)], ([, address]) => address!),
	)

/** The page and the guide or map behind an address, by their paths from the project root. */
export const modulesAt = async (address: string): Promise<ReadonlyArray<string>> => {
	const route = AppRoute.resolve(address).pipe(
		Option.map(({ route }) => route),
		Option.getOrUndefined,
	)

	if (route === undefined) return []

	const content = await findContent(route)

	return [
		...Arr.filter(modulesOf(route), module => /^src\/(pages|content)\//.test(module)),
		...(content === null || Lookup.$is("Missing")(content) ? [] : [content.value.module]),
	]
}

const git = (cwd: string, args: ReadonlyArray<string>) =>
	Arr.filter(
		Str.split("\0")(
			execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }),
		),
		Str.isNonEmpty,
	)

/** Reads the site and its browser tests as they are on disk. */
export const readSite = async (cwd: string): Promise<Site> => {
	const read = (file: string) => readFileSync(posix.join(cwd, file), "utf8")

	const tracked = Arr.filter(git(cwd, ["ls-files", "-z", "src", "tests/e2e"]), file =>
		existsSync(posix.join(cwd, file)),
	)

	const sources = new Map(
		Arr.map(tracked, file => [file, /\.tsx?$/.test(file) ? read(file) : ""] as const),
	)

	const specs = await Promise.all(
		Arr.map(
			Arr.filter(tracked, file => SPEC.test(file)),
			async file => {
				const source = sources.get(file) ?? ""

				// Some take their addresses from `fixtures/`.
				const fixtures = Arr.flatMap(importsOf(file, source), specifier =>
					Str.startsWith("./fixtures/")(specifier)
						? [sources.get(posix.join("tests/e2e", `${specifier}.ts`)) ?? ""]
						: [],
				)

				const addresses = Arr.flatMap([source, ...fixtures], addressesIn)

				return { file, modules: new Set((await Promise.all(Arr.map(addresses, modulesAt))).flat()) }
			},
		),
	)

	const pages = Arr.filter(importsOf(APP, sources.get(APP) ?? ""), Str.startsWith("./pages/"))

	return {
		importers: importersOf(sources),
		pages: new Set(
			Arr.flatMap(pages, page =>
				Str.startsWith("./pages/loading/")(page) ? [] : [`src/${Str.slice(2)(page)}.ts`],
			),
		),
		specs,
	}
}

/** As the lines a GitHub Actions step writes to `$GITHUB_OUTPUT`. */
export const renderOutputs = ({ unit, e2e }: Selection) =>
	`unit=${unit}\ne2e=${Predicate.isString(e2e) ? e2e : Arr.join(e2e, " ")}`

if (import.meta.main) {
	const base = process.argv[2] ?? "origin/master"

	Effect.promise(() => readSite(process.cwd())).pipe(
		Effect.map(site =>
			selectTests(site, git(process.cwd(), ["diff", "--name-only", "--no-renames", "-z", base])),
		),
		Effect.flatMap(selection => Console.log(renderOutputs(selection))),
		runMain,
	)
}
