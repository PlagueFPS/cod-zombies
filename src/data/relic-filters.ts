import type { RelicType } from "@/data/relics"
import { Array as Arr, HashSet, type Option } from "effect"
import { RELIC_TYPES } from "@/utils/constants"
import { filterSearchParam } from "@/utils/filter-helpers"
import { slugify } from "@/utils/shared-functions"

/** URL slug for a relic type. Same value the listing combobox writes into `type`. */
export const relicTypeSlug = (type: RelicType) => slugify(type)

/**
 * Type values the relics combobox may write into `?type=`.
 * Unknown slugs are dropped. An empty selection is omitted.
 */
export const relicTypeSearchParam = (values: Option.Option<readonly string[]>) =>
	filterSearchParam(HashSet.fromIterable(Arr.map(RELIC_TYPES, relicTypeSlug)), values)
