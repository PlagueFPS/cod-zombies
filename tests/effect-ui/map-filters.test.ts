import { Array as Arr, Option, Schema } from "effect"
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
