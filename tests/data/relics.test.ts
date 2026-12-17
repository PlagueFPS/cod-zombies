import { Option, Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { compareRelicReleaseDescending, getAdjacentRelics, getRelics } from "@/data/relics"
import { assertSortedDescByDate } from "@/tests/helpers"

describe("getRelics", () => {
	test("sorted by discovered date descending", () => {
		const dates = Arr.map(getRelics(), r => r.discoveredDate)
		expect(dates.length).toBeGreaterThan(1)
		assertSortedDescByDate(dates)
	})
})

describe("getAdjacentRelics", () => {
	test("matches getRelics order", () => {
		const relics = getRelics()
		const r1 = relics[Math.floor(relics.length / 2)]!
		const { prev, next } = getAdjacentRelics(r1.id)

		const idx = Option.getOrElse(
			Arr.findFirstIndex(relics, r => r.id === r1.id),
			() => -1,
		)

		expect(idx).toBeGreaterThanOrEqual(0)

		const expectedPrev =
			idx < relics.length - 1 ? Option.some(relics[idx + 1]!.id) : Option.none<string>()

		const expectedNext = idx > 0 ? Option.some(relics[idx - 1]!.id) : Option.none<string>()
		expect(prev.pipe(Option.map(n => n.id))).toEqual(expectedPrev)
		expect(next.pipe(Option.map(p => p.id))).toEqual(expectedNext)
	})
})

test("compareRelicReleaseDescending returns None for missing tie-break indexes", () => {
	expect(
		compareRelicReleaseDescending(
			{ id: "unknown-a", discoveredDate: "2026-01-01" },
			{ id: "unknown-b", discoveredDate: "2026-01-01" },
		),
	).toEqual(Option.none())
})
