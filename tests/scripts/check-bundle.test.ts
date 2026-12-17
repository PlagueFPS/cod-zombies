import { Option, Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	checkBundle,
	isPassing,
	parseChunk,
	renderReport,
	staticClosure,
	type BuildOutput,
	type BundleReport,
} from "@/scripts/check-bundle"

const HASH = "AbCd_-12"

const chunk = (name: string) => `assets/${name}-${HASH}.js`

const loadAll = (names: ReadonlyArray<string>) =>
	Arr.join(
		Arr.map(names, name => `()=>import("./${name}-${HASH}.js")`),
		",",
	)

const empty = (names: ReadonlyArray<string>) =>
	Arr.map(names, name => [chunk(name), "export{}"] as const)

const NO_LIMITS = {
	entry: Number.MAX_SAFE_INTEGER,
	mapPage: Number.MAX_SAFE_INTEGER,
	css: Number.MAX_SAFE_INTEGER,
	worker: Number.MAX_SAFE_INTEGER,
}

/** A build shaped like the site's: pages and popups behind dynamic imports, shared code beside them. */
const healthyClient = () =>
	new Map([
		[
			chunk("index"),
			`import{t as e}from"./shared-${HASH}.js";const p=[${loadAll([
				"home",
				"map",
				"search-popup",
				"mobile-menu",
				"feedback-form",
				"contact-form",
				"newsletter-forms",
			])}];export{e,p}`,
		],
		[chunk("shared"), "var t=1;export{t}"],
		[chunk("home"), `import"./shared-${HASH}.js";import"./map-Icon5678.js"`],
		// lucide's map icon shares the page's name, but nothing loads it on demand.
		["assets/map-Icon5678.js", "export var m=1"],
		[
			chunk("map"),
			`import"./shared-${HASH}.js";import"./map-only-${HASH}.js";const d=[${loadAll([
				"map-drawer",
				"map-search-popup",
				"settings-panel",
			])}]`,
		],
		[chunk("map-only"), "export var o=1"],
		[chunk("search-popup"), `const i=${loadAll(["search-items"])}`],
		[chunk("feedback-form"), `import"./form-dialog-${HASH}.js"`],
		[chunk("contact-form"), `import"./form-dialog-${HASH}.js"`],
		...empty(["search-items", "mobile-menu", "form-dialog", "newsletter-forms"]),
		...empty(["map-drawer", "map-search-popup", "settings-panel"]),
		["assets/style-AbCd1234.css", ".a{color:red}"],
	])

const build = (edits: ReadonlyArray<readonly [string, string | undefined]> = []): BuildOutput => {
	const client = healthyClient()

	for (const [file, source] of edits) {
		if (source === undefined) client.delete(file)
		else client.set(file, source)
	}

	return {
		indexHtml: `<script type="module" crossorigin src="/${chunk("index")}"></script>`,
		client,
		worker: ["export default {}"],
	}
}

const problemsOf = (report: BundleReport, name: string) =>
	Arr.findFirst(report.invariants, invariant => invariant.name === name).pipe(
		Option.map(invariant => invariant.problems),
		Option.getOrUndefined,
	)

describe("staticClosure", () => {
	test("follows imports and re-exports but not dynamic imports", () => {
		const graph = new Map([
			["assets/a.js", parseChunk("assets/a.js", `import"./b.js";const l=()=>import("./d.js")`)],
			["assets/b.js", parseChunk("assets/b.js", `export*from"./c.js"`)],
			["assets/c.js", parseChunk("assets/c.js", `import{x}from"./b.js";export{x}`)],
			["assets/d.js", parseChunk("assets/d.js", "")],
		])

		expect([...staticClosure(graph, "assets/a.js").keys()]).toEqual([
			"assets/a.js",
			"assets/b.js",
			"assets/c.js",
		])
	})
})

describe("checkBundle", () => {
	test("passes a build that keeps every lazy chunk behind a dynamic import", () => {
		const report = checkBundle(build(), NO_LIMITS)

		expect(Arr.flatMap(report.invariants, invariant => invariant.problems)).toEqual([])
		expect(isPassing(report)).toBe(true)
	})

	test("names the import chain when shared code pulls a lazy chunk into the entry", () => {
		const report = checkBundle(
			build([[chunk("shared"), `import"./map-drawer-${HASH}.js";var t=1;export{t}`]]),
			NO_LIMITS,
		)

		expect(problemsOf(report, "Entry loads no lazy chunk")).toEqual([
			`${chunk("index")} → ${chunk("shared")} → ${chunk("map-drawer")}`,
		])
		expect(problemsOf(report, "Map page loads no drawer, search or settings")).toEqual([
			`${chunk("map")} → ${chunk("shared")} → ${chunk("map-drawer")}`,
		])
		expect(isPassing(report)).toBe(false)
	})

	test("fails when the search popup imports its items statically", () => {
		const report = checkBundle(
			build([[chunk("search-popup"), `import"./search-items-${HASH}.js"`]]),
			NO_LIMITS,
		)

		expect(problemsOf(report, "Search popup loads no search items")).toEqual([
			`${chunk("search-popup")} → ${chunk("search-items")}`,
		])
	})

	test("fails when a lazy chunk is gone, as when a static import merges it", () => {
		const report = checkBundle(build([[chunk("settings-panel"), undefined]]), NO_LIMITS)

		expect(problemsOf(report, "Every lazy chunk and page exists")).toEqual([
			`no chunk named "settings-panel": a static import may have merged it into its importer`,
		])
	})

	test("fails on a second stylesheet and on selectors that recheck the whole subtree", () => {
		const report = checkBundle(
			build([
				["assets/style-AbCd1234.css", ".a:last-child *{color:red}.b:has([data-loading]){}"],
				["assets/guide-AbCd1234.css", ".c{}"],
			]),
			NO_LIMITS,
		)

		expect(problemsOf(report, "One client stylesheet")).toHaveLength(1)
		expect(problemsOf(report, "No `:last-child *` in client CSS")).toEqual(["1 occurrence(s)"])
		expect(problemsOf(report, "No `:has([data-load` in client CSS")).toEqual(["1 occurrence(s)"])
	})

	test("finds the server cookie parser by its minified body", () => {
		const report = checkBundle(
			build([
				[
					chunk("shared"),
					"var t=e=>{let n=e;return n.charCodeAt(0)===34&&(n=n.slice(1,-1).trim()),n};export{t}",
				],
			]),
			NO_LIMITS,
		)

		expect(problemsOf(report, "No server cookie parser in client")).toEqual([
			`Cookies.parseHeader in ${chunk("shared")}`,
		])
	})

	test("counts only the map page's own chunks against its budget and fails past a budget", () => {
		const mapPage = (output: BuildOutput) =>
			Arr.findFirst(
				checkBundle(output, NO_LIMITS).sizes,
				size => size.name === "Map page beyond entry",
			).pipe(Option.map(size => size.bytes))

		expect(mapPage(build([[chunk("shared"), "var t=2,u=3;export{t,u}"]]))).toEqual(mapPage(build()))
		expect(mapPage(build([[chunk("map-only"), "export var o=12345"]]))).not.toEqual(
			mapPage(build()),
		)

		const report = checkBundle(build(), { ...NO_LIMITS, css: 1 })

		expect(isPassing(report)).toBe(false)
		expect(renderReport(report)).toContain("| Client stylesheet |")
		expect(renderReport(report)).toMatch(/\| Client stylesheet \|[^\n]*❌/)
	})
})
