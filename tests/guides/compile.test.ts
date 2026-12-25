import { Array as Arr, Predicate, String as Str } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { compileGuide } from "@/guides/compile"

const compile = (...lines: ReadonlyArray<string>) =>
	compileGuide(Arr.join(lines, "\n"), "main-quests/example")

describe("compileGuide", () => {
	test("lists the headings with the ids links use", () => {
		const { headings } = compile(
			"## Step 1: Extract the Truth",
			"",
			"### Ray Gun MKII-*Wraith* Fire",
		)

		expect(headings).toEqual([
			{ level: 2, text: "Step 1: Extract the Truth", id: "step-1-extract-the-truth" },
			{ level: 3, text: "Ray Gun MKII-Wraith Fire", id: "ray-gun-mkii-wraith-fire" },
		])
	})

	test("leaves tables out of the reading time", () => {
		const row = `| ${Str.repeat(50)("word ")} | b |`

		expect(
			compile("Short.", "", "| A | B |", "| - | - |", ...Arr.replicate(row, 20)).minutesToRead,
		).toBe(1)
		expect(compile(Str.repeat(401)("word ")).minutesToRead).toBe(3)
	})

	test("resolves the tip of an item and of everything its card names", () => {
		const { tips } = compile('Drink :Perk{id="juggernog" game="black-ops-6"} first.')
		const juggernog = tips["Perk/juggernog/black-ops-6"]

		expect(juggernog).toMatchObject({ kind: "Perk", title: "Juggernog" })

		const augments =
			juggernog?._tag === "Gear" ? [...juggernog.majorAugments, ...juggernog.minorAugments] : []

		expect(augments.length).toBeGreaterThan(0)
		expect(Arr.filter(augments, key => tips[key] === undefined)).toEqual([])
	})

	test("fails on an item that doesn't exist, so a typo can't be published", () => {
		expect(() => compile(':Perk{id="jugernog"}')).toThrow("jugernog")
		expect(() => compile(':Perk{id="juggernog" game="black-ops-66"}')).toThrow("black-ops-66")
	})

	test("fails on an island that doesn't exist or misses an attribute", () => {
		expect(() => compile('::Imge{src="/content/a.webp"}')).toThrow("Imge")
		expect(() => compile('::Image{caption="No source"}')).toThrow("src")
	})

	test("draws a carousel from its images", () => {
		const { carousels } = compile(
			":::Carousel",
			'::Image{src="/content/a.webp" caption="First"}',
			'::Image{src="/content/b.webp" caption="Second"}',
			":::",
		)

		expect(carousels).toEqual([
			[
				{ src: "/content/a.webp", caption: "First" },
				{ src: "/content/b.webp", caption: "Second" },
			],
		])
	})

	test("validates YouTube links and extracts id, start offset, and preceding heading title", () => {
		const { document } = compile(
			"### Solo Guide by Joltz",
			"",
			'::YouTube{video="https://youtu.be/aLL3jmoiKhE?si=abc&t=20"}',
		)

		const island = document.blocks[1]

		expect(island !== undefined && Predicate.isTagged(island, "Island")).toBe(true)
		expect(island).toMatchObject({
			name: "YouTube",
			attributes: {
				id: "aLL3jmoiKhE",
				start: "20",
				title: "Solo Guide by Joltz",
			},
		})
	})

	test("fails on an invalid YouTube video URL", () => {
		expect(() => compile('::YouTube{video="https://example.com/not-youtube"}')).toThrow(
			"Invalid YouTube video URL",
		)
	})
})
