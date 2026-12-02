import { Predicate, Record as Rec } from "effect"

/** Optional keys of `A`, without `undefined` in their values. */
export type OmitUndefined<A> = { [K in keyof A]?: Exclude<A[K], undefined> }

/**
 * Drops the keys whose value is `undefined`. Use it to pass maybe-missing values to library props
 * that must be left out rather than set to `undefined`, such as TanStack Router's link options.
 */
export const omitUndefined = <A extends object>(record: A): OmitUndefined<A> =>
	// SAFETY: the result keeps only the keys of `record` whose values are not `undefined`.
	Rec.filter(
		record as Record<keyof A & string, A[keyof A]>,
		Predicate.isNotUndefined,
	) as OmitUndefined<A>
