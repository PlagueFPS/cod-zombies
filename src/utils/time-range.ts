/**
 * Returns the midpoint of an estimated time range (min/max in minutes) for sorting.
 * @param range - The time range with min and max in minutes.
 * @returns The midpoint in minutes.
 */
export const getEstimatedTimeMidpoint = (range: { min: number; max: number }) =>
	(range.min + range.max) / 2

/**
 * Sorts estimated time ranges in ascending order (shortest to longest) by midpoint.
 * @param a - The first time range.
 * @param b - The second time range.
 * @returns A positive number if a should come before b, a negative number if a should come after b, or 0 if they are equal.
 */
export const sortEstimatedTime = (
	a: { min: number; max: number },
	b: { min: number; max: number },
) => getEstimatedTimeMidpoint(a) - getEstimatedTimeMidpoint(b)

const formatMinutesForDisplay = (m: number) => {
	const mins = Math.round(m)

	if (mins < 60) return `${mins}m`
	const hours = Math.floor(mins / 60)
	const remainder = mins % 60

	return remainder === 0 ? `${hours}h` : `${hours}h ${remainder}m`
}

/**
 * Formats a time range (min/max in minutes) for display, e.g. "45m", "1h 30m", "45m-1h 30m".
 * @param range - The time range with min and max in minutes.
 * @returns A formatted string for the time range.
 */
export const formatEstimatedTimeRange = (range: { min: number; max: number }) => {
	const minLabel = formatMinutesForDisplay(range.min)
	const maxLabel = formatMinutesForDisplay(range.max)

	return minLabel === maxLabel ? minLabel : `${minLabel}-${maxLabel}`
}

/**
 * Formats the midpoint of a time range for display, e.g. "45m", "1h", "1h 20m".
 * @param range - The time range with min and max in minutes.
 * @returns A formatted string for the midpoint.
 */
export const formatEstimatedTimeMidpoint = (range: { min: number; max: number }) =>
	formatMinutesForDisplay(getEstimatedTimeMidpoint(range))
