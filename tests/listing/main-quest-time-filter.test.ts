import { Array as Arr, Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	MAIN_QUEST_TIME_RANGE_FILTERS,
	MAIN_QUEST_TIME_RANGE_OPEN_END_SLUG,
	mainQuestMidpointMatchesAnyTimeSlug,
	mainQuestMidpointMatchesTimeRange,
} from "@/listing/main-quest-filters"

const rangeBySlug = (slug: string) =>
	Option.getOrUndefined(Arr.findFirst(MAIN_QUEST_TIME_RANGE_FILTERS, r => r.slug === slug))!

describe("mainQuestMidpointMatchesTimeRange", () => {
	test("under-30: inclusive min, exclusive max", () => {
		const range = rangeBySlug("under-30")
		expect(mainQuestMidpointMatchesTimeRange(0, range)).toBe(true)
		expect(mainQuestMidpointMatchesTimeRange(29.9, range)).toBe(true)
		expect(mainQuestMidpointMatchesTimeRange(30, range)).toBe(false)
	})

	test("30-60: lower bound inclusive, upper exclusive", () => {
		const range = rangeBySlug("30-60")
		expect(mainQuestMidpointMatchesTimeRange(29.9, range)).toBe(false)
		expect(mainQuestMidpointMatchesTimeRange(30, range)).toBe(true)
		expect(mainQuestMidpointMatchesTimeRange(59.9, range)).toBe(true)
		expect(mainQuestMidpointMatchesTimeRange(60, range)).toBe(false)
	})

	test("60-120: lower bound inclusive, upper exclusive", () => {
		const range = rangeBySlug("60-120")
		expect(mainQuestMidpointMatchesTimeRange(59.9, range)).toBe(false)
		expect(mainQuestMidpointMatchesTimeRange(60, range)).toBe(true)
		expect(mainQuestMidpointMatchesTimeRange(119.9, range)).toBe(true)
		expect(mainQuestMidpointMatchesTimeRange(120, range)).toBe(false)
	})

	test("120-plus: inclusive on both ends (open-ended max)", () => {
		const range = rangeBySlug(MAIN_QUEST_TIME_RANGE_OPEN_END_SLUG)
		expect(mainQuestMidpointMatchesTimeRange(119.9, range)).toBe(false)
		expect(mainQuestMidpointMatchesTimeRange(120, range)).toBe(true)
		expect(mainQuestMidpointMatchesTimeRange(500, range)).toBe(true)
	})
})

describe("mainQuestMidpointMatchesAnyTimeSlug", () => {
	test("matches when any selected slug bucket contains the midpoint", () => {
		expect(mainQuestMidpointMatchesAnyTimeSlug(45, ["30-60", "60-120"])).toBe(true)
	})

	test("returns false when midpoint falls outside all selected buckets", () => {
		expect(mainQuestMidpointMatchesAnyTimeSlug(45, ["under-30", "120-plus"])).toBe(false)
	})

	test("ignores unknown slugs", () => {
		expect(mainQuestMidpointMatchesAnyTimeSlug(45, ["not-a-filter"])).toBe(false)
	})
})
