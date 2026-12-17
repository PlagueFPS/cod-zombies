import type { MainQuestDifficulty } from "@/data/maps"
import type { RelicType } from "@/data/relics"
import type { ZombieSpeed, ZombieType } from "@/data/zombies"
import { Array as Arr, Option, Predicate } from "effect"
import { MAIN_QUEST_DIFFICULTIES, RELIC_TYPES } from "@/utils/constants"
import { dateFrom } from "@/utils/system-time"

/**
 * Gets the previous and next items adjacent to the given item ID.
 * This function assumes the array is sorted in descending order.
 * @param items - The array of items to search.
 * @param itemId - The ID of the item in the array to find adjacent items for.
 */
export const getAdjacentItems = <T extends { id: string }>(items: T[], itemId: string) => {
	const index = Option.getOrElse(
		Arr.findFirstIndex(items, item => item.id === itemId),
		() => -1,
	)

	if (index === -1) {
		return { prev: Option.none(), next: Option.none() }
	}

	const prevItem = items.at(index + 1)
	const nextItem = items.at(index - 1)
	let prev: Option.Option<T> = Option.none()
	let next: Option.Option<T> = Option.none()

	if (
		index < items.length - 1 &&
		Predicate.isNotNullish(prevItem) &&
		Predicate.isTruthy(prevItem)
	) {
		prev = Option.some(prevItem)
	}

	if (index > 0 && Predicate.isNotNullish(nextItem) && Predicate.isTruthy(nextItem)) {
		next = Option.some(nextItem)
	}

	return { prev, next }
}

/**
 * Sorts difficulties in ascending order.
 * @param a - The first difficulty.
 * @param b - The second difficulty.
 * @returns A negative number if a should come before b, a positive number if a should come after b, or 0 if they are equal.
 */
export const sortDifficulties = (a: MainQuestDifficulty, b: MainQuestDifficulty) =>
	MAIN_QUEST_DIFFICULTIES.indexOf(a) - MAIN_QUEST_DIFFICULTIES.indexOf(b)

/**
 * Sorts dates in ascending order.
 * @param a - The first date.
 * @param b - The second date.
 * @returns A positive number if `a` is older than `b`, a negative number for the inverse, or 0 if they are equal
 */
export const sortDates = (a: string | Date, b: string | Date) => {
	const dateA = dateFrom(a)
	const dateB = dateFrom(b)

	return dateA.getTime() - dateB.getTime()
}

/**
 * Sorts zombie types in ascending order.
 * @param a - The first zombie type.
 * @param b - The second zombie type.
 * @returns A negative number if a should come before b, a positive number if a should come after b, or 0 if they are equal.
 */
export const sortZombieTypes = (a: ZombieType, b: ZombieType) => {
	const typeOrder: ZombieType[] = ["Normal", "Special", "Elite", "Boss"]

	return typeOrder.indexOf(a) - typeOrder.indexOf(b)
}

/**
 * Sorts relic types in ascending order.
 * @param a - The first relic type.
 * @param b - The second relic type.
 * @returns A negative number if a should come before b, a positive number if a should come after b, or 0 if they are equal.
 */
export const sortRelicTypes = (a: RelicType, b: RelicType) =>
	RELIC_TYPES.indexOf(a) - RELIC_TYPES.indexOf(b)

/**
 * Sorts zombie speeds in ascending order.
 * @param a - The first zombie speed.
 * @param b - The second zombie speed.
 * @returns A negative number if a should come before b, a positive number if a should come after b, or 0 if they are equal.
 */
export const sortZombieSpeeds = (a: ZombieSpeed, b: ZombieSpeed) => {
	const speedOrder: ZombieSpeed[] = ["Slow", "Moderate", "Fast"]

	return speedOrder.indexOf(a) - speedOrder.indexOf(b)
}

/**
 * Compares two optional values using a comparison function.
 * @param a - The first optional value.
 * @param b - The second optional value.
 * @param compareFn - The comparison function.
 * @returns A negative number if a should come before b, a positive number if a should come after b, or 0 if they are equal.
 */
export const compareByOptionalSome = <T>(
	a: Option.Option<T>,
	b: Option.Option<T>,
	compareFn: (x: T, y: T) => number,
) => {
	if (Option.isSome(a) && Option.isSome(b)) {
		return compareFn(a.value, b.value)
	}

	if (Option.isSome(a)) return -1

	if (Option.isSome(b)) return 1

	return 0
}
