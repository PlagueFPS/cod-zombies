import type { MainQuestDifficulty } from "@/data/maps"
import { Array as Arr, HashSet, Option, Predicate, Number as Num } from "effect"
import { filterSearchParam } from "@/listing/filter-helpers"
import { MAIN_QUEST_DIFFICULTIES } from "@/utils/constants"
import { slugify } from "@/utils/format"

/** URL slug for a main quest difficulty. Same value the listing combobox writes into `difficulty`. */
export const mainQuestDifficultySlug = (difficulty: MainQuestDifficulty) => slugify(difficulty)

/**
 * Difficulty values the main-quest combobox may write into `?difficulty=`.
 * Unknown slugs are dropped. An empty selection is omitted.
 */
export const mainQuestDifficultySearchParam = (values: Option.Option<readonly string[]>) =>
	filterSearchParam(
		HashSet.fromIterable(Arr.map(MAIN_QUEST_DIFFICULTIES, mainQuestDifficultySlug)),
		values,
	)

export interface MainQuestTimeRangeFilter {
	readonly id: string
	readonly slug: string
	readonly title: string
	readonly minMins: number
	readonly maxMins: number
}

/** Time range options for filtering main quests by completion time (midpoint). */
export const MAIN_QUEST_TIME_RANGE_FILTERS: MainQuestTimeRangeFilter[] = [
	{ id: "under-30", slug: "under-30", title: "Under 30 min", minMins: 0, maxMins: 30 },
	{ id: "30-60", slug: "30-60", title: "30 min–1 hr", minMins: 30, maxMins: 60 },
	{ id: "60-120", slug: "60-120", title: "1–2 hrs", minMins: 60, maxMins: 120 },
	{ id: "120-plus", slug: "120-plus", title: "2+ hrs", minMins: 120, maxMins: Infinity },
]

/** Slug for the open-ended 2+ hour filter (inclusive upper bound). */
export const MAIN_QUEST_TIME_RANGE_OPEN_END_SLUG = "120-plus" as const

/**
 * Whether a completion-time midpoint (minutes) falls in a filter bucket.
 * Non-open ranges use a half-open interval `[minMins, maxMins)`; `120-plus` is inclusive on both ends.
 */
export function mainQuestMidpointMatchesTimeRange(
	midpoint: number,
	range: Pick<MainQuestTimeRangeFilter, "slug" | "minMins" | "maxMins">,
): boolean {
	if (range.slug === MAIN_QUEST_TIME_RANGE_OPEN_END_SLUG) {
		return Num.between(midpoint, { minimum: range.minMins, maximum: range.maxMins })
	}

	return midpoint >= range.minMins && midpoint < range.maxMins
}

/** True when the midpoint matches any known time-filter slug (unknown slugs are ignored). */
export function mainQuestMidpointMatchesAnyTimeSlug(
	midpoint: number,
	slugs: readonly string[],
): boolean {
	return Arr.some(slugs, slug => {
		const range = Option.getOrUndefined(
			Arr.findFirst(MAIN_QUEST_TIME_RANGE_FILTERS, r => r.slug === slug),
		)

		if (!(Predicate.isNotNullish(range) && Predicate.isTruthy(range))) return false

		return mainQuestMidpointMatchesTimeRange(midpoint, range)
	})
}
