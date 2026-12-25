import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { hideAll, isShown, shareable, showAll, toggle, type MapFilters } from "@/map/filters"

const ids = ["a", "b", "c", "d"] as const

// "z" stands for an id of another layer.
const idsArb = Schema.Literals([...ids, "z"]).pipe(Schema.UniqueArray, Arbitrary.schema)

const filtersArb = Arbitrary.all({ include: idsArb, exclude: idsArb })

const shownBy = (filters: MapFilters) => Arr.filter(ids, id => isShown(filters, id))

test("shows ids by the include and exclude lists", () => {
	expect(isShown({ include: [], exclude: [] }, "perk")).toBe(true)
	expect(isShown({ include: ["perk"], exclude: [] }, "perk")).toBe(true)
	expect(isShown({ include: ["label"], exclude: [] }, "perk")).toBe(false)
	expect(isShown({ include: ["perk"], exclude: ["perk"] }, "perk")).toBe(false)
})

test("shows and hides every id", () => {
	expect(shownBy(showAll)).toEqual([...ids])
	expect(shownBy(hideAll(ids))).toEqual([])
})

describe("toggle", () => {
	it.prop(
		"flips one id and leaves the rest",
		[filtersArb, Arbitrary.schema(Schema.Literals(ids))],
		([filters, id]) => {
			const next = toggle(filters, ids, id)

			for (const other of ids)
				expect(isShown(next, other)).toBe(
					other === id ? !isShown(filters, id) : isShown(filters, other),
				)
		},
	)

	test("keeps what another layer hides", () => {
		expect(toggle({ include: [], exclude: ["z"] }, ids, "a")).toEqual({
			include: [],
			exclude: ["z", "a"],
		})
	})
})

describe("shareable", () => {
	it.prop("shows the same ids with one list, the shorter", [filtersArb], ([filters]) => {
		const shared = shareable(filters, ids)
		const shown = shownBy(filters)

		expect(shownBy(shared)).toEqual(shown)
		expect(shared.include.length === 0 || shared.exclude.length === 0).toBe(true)

		// With nothing shown, only an exclude list can say so.
		if (shown.length > 0)
			expect(shared.include.length + shared.exclude.length).toBe(
				Math.min(shown.length, ids.length - shown.length),
			)
	})

	test("lists what shows when fewer show, and what hides otherwise", () => {
		expect(shareable({ include: ["a"], exclude: [] }, ids)).toEqual({ include: ["a"], exclude: [] })
		expect(shareable({ include: [], exclude: ["a"] }, ids)).toEqual({ include: [], exclude: ["a"] })
		expect(shareable(hideAll(ids), ids)).toEqual({ include: [], exclude: [...ids] })
	})
})
