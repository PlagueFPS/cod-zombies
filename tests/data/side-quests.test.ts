import { Option, Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { getMapByKey } from "@/data/maps"
import {
	compareSideQuestDescending,
	getAdjacentSideQuests,
	getSideQuestByKey,
	getSideQuests,
} from "@/data/side-quests"
import { assertSortedDescByDate } from "@/tests/helpers"

describe("getSideQuests", () => {
	test("sorted by map release date descending", () => {
		const dates = Arr.map(
			getSideQuests(),
			quest => getMapByKey(quest.map).pipe(Option.getOrThrow).releaseDate,
		)

		expect(dates.length).toBeGreaterThan(1)
		assertSortedDescByDate(dates)
	})
})

describe("getSideQuestByKey", () => {
	test("returns None when the side quest does not exist", () => {
		const s = getSideQuestByKey("invalid-side-quest")
		expect(Option.isNone(s)).toBe(true)
	})

	test("returns Some when the side quest exists", () => {
		const s = getSideQuestByKey("115-clock-tower").pipe(Option.getOrThrow)
		expect(s.id).toBe("115-clock-tower")
	})
})

describe("getAdjacentSideQuests", () => {
	test("matches getSideQuests order", () => {
		const quests = getSideQuests()
		const q1 = quests[Math.floor(quests.length / 2)]!
		const { prev, next } = getAdjacentSideQuests(q1.id)

		const idx = Option.getOrElse(
			Arr.findFirstIndex(quests, q => q.id === q1.id),
			() => -1,
		)

		expect(idx).toBeGreaterThanOrEqual(0)

		const expectedPrev =
			idx < quests.length - 1 ? Option.some(quests[idx + 1]!.id) : Option.none<string>()

		const expectedNext = idx > 0 ? Option.some(quests[idx - 1]!.id) : Option.none<string>()
		expect(prev.pipe(Option.map(n => n.id))).toEqual(expectedPrev)
		expect(next.pipe(Option.map(p => p.id))).toEqual(expectedNext)
	})

	test("prev is Some and Next is None when the first side quest is provided", () => {
		const first = Arr.head(getSideQuests()).pipe(Option.getOrThrow)
		const { prev, next } = getAdjacentSideQuests(first.id)
		expect(Option.isSome(prev)).toBe(true)
		expect(Option.isNone(next)).toBe(true)
	})

	test("prev is None and Next is Some when the last side quest is provided", () => {
		const last = Arr.last(getSideQuests()).pipe(Option.getOrThrow)
		const { prev, next } = getAdjacentSideQuests(last.id)
		expect(Option.isNone(prev)).toBe(true)
		expect(Option.isSome(next)).toBe(true)
	})
})

test("compareSideQuestDescending returns None for missing tie-break indexes", () => {
	expect(
		compareSideQuestDescending(
			{ id: "unknown-a", map: "der-eisendrache" },
			{ id: "unknown-b", map: "der-eisendrache" },
		),
	).toEqual(Option.none())
})
