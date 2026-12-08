import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Option, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { FilterIds, hiddenOf, searchOf, toggle } from "../../effect-ui/src/map/filters"

const all = ["perk", "trap", "door-buy", "mystery-box"]

const decode = Schema.decodeUnknownOption(Schema.Struct({ exclude: FilterIds }))

describe("filters", () => {
	test("include shows only its ids and exclude hides its ids", () => {
		expect([...hiddenOf({ include: ["perk", "trap"] }, all)]).toEqual(["door-buy", "mystery-box"])
		expect([...hiddenOf({ exclude: ["trap"] }, all)]).toEqual(["trap"])
		expect([...hiddenOf({ include: ["perk", "trap"], exclude: ["trap"] }, all)]).toEqual([
			"trap",
			"door-buy",
			"mystery-box",
		])
	})

	test("ids from another layer are ignored", () => {
		expect([...hiddenOf({ exclude: ["portal"] }, all)]).toEqual([])
	})

	test("the link lists whichever side is shorter", () => {
		expect(searchOf(new Set(), all)).toEqual({ include: undefined, exclude: undefined })
		expect(searchOf(new Set(["trap"]), all)).toEqual({ include: undefined, exclude: ["trap"] })
		expect(searchOf(new Set(["trap", "door-buy", "mystery-box"]), all)).toEqual({
			include: ["perk"],
			exclude: undefined,
		})
		// Hiding everything has nothing to include, so it excludes.
		expect(searchOf(new Set(all), all)).toEqual({ include: undefined, exclude: all })
	})

	test("every hidden set round trips through the link", () => {
		for (let mask = 0; mask < 2 ** all.length; mask++) {
			const hidden = new Set(Arr.filter(all, (_, i) => ((mask >> i) & 1) === 1))

			expect(hiddenOf(searchOf(hidden, all), all)).toEqual(hidden)
		}
	})

	test("a group toggles together, showing all of it when any is hidden", () => {
		expect([...toggle(new Set(["perk"]), ["perk", "trap"])]).toEqual([])
		expect([...toggle(new Set(), ["perk", "trap"])]).toEqual(["perk", "trap"])
	})

	test("old links that wrote a JSON array still decode", () => {
		expect(decode({ exclude: ['["perk","trap"]'] })).toEqual(
			Option.some({ exclude: ["perk", "trap"] }),
		)
		expect(decode({ exclude: ["perk", "trap"] })).toEqual(
			Option.some({ exclude: ["perk", "trap"] }),
		)
		expect(decode({ exclude: ["[not json"] })).toEqual(Option.some({ exclude: ["[not json"] }))
	})
})

// A layer's filter ids, each paired with whether the reader hid it.
const idArb = Arbitrary.schema(Schema.String.check(Schema.isPattern(/^[a-z][a-z-]{0,11}$/)))

const layerArb = Arbitrary.array(Arbitrary.all([idArb, Arbitrary.schema(Schema.Boolean)]), {
	maxLength: 24,
}).pipe(Arbitrary.map(Arr.dedupeWith(([a], [b]) => a === b)))

const hiddenIn = (layer: ReadonlyArray<readonly [string, boolean]>): ReadonlySet<string> =>
	new Set(
		Arr.map(
			Arr.filter(layer, ([, hide]) => hide),
			([id]) => id,
		),
	)

const decodeSearch = Schema.decodeUnknownOption(
	Schema.Struct({ include: FilterIds, exclude: FilterIds }),
)

// Writes the params the way the address bar holds them, then reads them back.
const throughUrl = (search: ReturnType<typeof searchOf>) => {
	const params = new URLSearchParams()

	for (const id of search.include ?? []) params.append("include", id)

	for (const id of search.exclude ?? []) params.append("exclude", id)

	const read = (key: string) => (params.has(key) ? params.getAll(key) : undefined)

	return decodeSearch({ include: read("include"), exclude: read("exclude") })
}

describe("filter properties", () => {
	it.prop(
		"a link opens with exactly the hidden markers it was made with",
		[layerArb],
		([layer]) => {
			const all = Arr.map(layer, ([id]) => id)
			const hidden = hiddenIn(layer)

			expect(
				Option.map(throughUrl(searchOf(hidden, all)), search => hiddenOf(search, all)),
			).toEqual(Option.some(hidden))
		},
	)

	it.prop("a link never lists more ids than it hides", [layerArb], ([layer]) => {
		const all = Arr.map(layer, ([id]) => id)
		const hidden = hiddenIn(layer)
		const search = searchOf(hidden, all)
		const listed = (search.include?.length ?? 0) + (search.exclude?.length ?? 0)

		expect(listed).toBeLessThanOrEqual(hidden.size)
	})

	it.prop(
		"hidden ids always belong to the layer",
		[layerArb, Arbitrary.array(idArb)],
		([layer, other]) => {
			const all = Arr.map(layer, ([id]) => id)

			for (const id of hiddenOf({ include: other, exclude: other }, all)) expect(all).toContain(id)
		},
	)
})
