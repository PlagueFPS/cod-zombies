import { Array as Arr } from "effect"
import { beforeAll, describe, expect, test } from "vite-plus/test"
import {
	addressesIn,
	importsOf,
	readSite,
	renderOutputs,
	selectTests,
	type Selection,
	type Site,
} from "@/scripts/changed-tests"

describe("the tests a change needs", () => {
	let site: Site

	beforeAll(async () => {
		site = await readSite(process.cwd())
	})

	const everything: Selection = { unit: "all", e2e: "all" }

	test.each([
		"bun.lock",
		"vite.config.ts",
		"index.html",
		"public/logo.webp",
		"src/styles/globals.css",
		".github/workflows/ci.yml",
		"a-new-folder/file.ts",
	])("%s needs every test", file => {
		expect(selectTests(site, [file])).toEqual(everything)
	})

	test.each([
		"src/App.ts",
		"src/worker.ts",
		"src/components/layout/header.ts",
		"src/server/pages.ts",
		"src/a-deleted-file.ts",
		"tests/e2e/helpers/ui.ts",
	])("%s needs every browser test", file => {
		expect(selectTests(site, [file]).e2e).toBe("all")
	})

	test("code of one page needs the browser tests that open it", () => {
		const { unit, e2e } = selectTests(site, ["src/map/view.ts"])

		expect(unit).toBe("changed")
		expect(e2e).toContain("tests/e2e/map-navigation.spec.ts")
		expect(e2e).toContain("tests/e2e/open-graph.spec.ts")
		expect(e2e).not.toContain("tests/e2e/carousel.spec.ts")
	})

	test("a guide needs every unit test, and the browser tests that open that guide", () => {
		expect(selectTests(site, ["src/content/main-quests/totenreich.md"])).toEqual({
			unit: "all",
			e2e: [
				"tests/e2e/carousel.spec.ts",
				"tests/e2e/open-graph.spec.ts",
				"tests/e2e/routing-errors.spec.ts",
			],
		})
		expect(selectTests(site, ["src/content/side-quests/ace-of-spades.md"]).e2e).toBe("none")
	})

	test("what guides compile from needs every unit test, as Vitest sees no import of it", () => {
		expect(selectTests(site, ["src/data/perks.ts"]).unit).toBe("all")
	})

	test("a browser test needs only itself", () => {
		expect(selectTests(site, ["tests/e2e/popups.spec.ts"])).toEqual({
			unit: "none",
			e2e: ["tests/e2e/popups.spec.ts"],
		})
	})

	test("docs need none", () => {
		expect(selectTests(site, ["AGENTS.md", ".agents/skills/a/SKILL.md"])).toEqual({
			unit: "none",
			e2e: "none",
		})
	})

	test("one far-reaching file outweighs the rest", () => {
		expect(selectTests(site, ["AGENTS.md", "src/map/view.ts", "bun.lock"])).toEqual(everything)
	})

	test("every browser test opens a page the site has", () => {
		expect(site.specs.length).toBeGreaterThan(0)
		expect(Arr.filter(site.specs, ({ modules }) => modules.size === 0)).toEqual([])
	})
})

test("reads the imports that run, and no types", () => {
	const source = `
		import type { A } from "./a"
		import { type B } from "./b"
		import { c } from "./c"
		import "./d.css"
		export { e } from "./e"
		export type { F } from "./f"
		const g = () => import("./g")
	`

	expect(importsOf("file.ts", source)).toEqual(["./c", "./d.css", "./e", "./g"])
})

test("finds addresses inside selectors too", () => {
	expect(addressesIn(`page.goto("/maps"); page.locator('a[href="/maps/terminus"]')`)).toEqual([
		"/maps",
		"/maps/terminus",
	])
})

test("writes a line for each output", () => {
	expect(renderOutputs({ unit: "changed", e2e: ["a.spec.ts", "b.spec.ts"] })).toBe(
		"unit=changed\ne2e=a.spec.ts b.spec.ts",
	)
})
