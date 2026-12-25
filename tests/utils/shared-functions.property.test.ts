import { it } from "@effect/vitest"
import { Arbitrary, Schema } from "effect"
import { describe, expect } from "vite-plus/test"
import { slugify } from "@/utils/format"
import { formatEstimatedTimeMidpoint, formatEstimatedTimeRange } from "@/utils/time-range"

const SLUG = /^(?:[a-z0-9]+(?:-[a-z0-9]+)*)$/

/** A value in the property domain that `Math.round` maps to `rounded`. */
function minutesRoundingTo(rounded: number): Arbitrary.Arbitrary<number> {
	const min = rounded === 0 ? 0 : rounded - 0.5
	const max = Math.min(10_000, rounded + 0.5)

	return Arbitrary.schema(
		Schema.Finite.check(Schema.isBetween({ minimum: min, maximum: max })),
	).pipe(Arbitrary.filter(value => Math.round(value) === rounded))
}

const sameRoundedPairArb = Arbitrary.schema(
	Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 10_000 })),
).pipe(
	Arbitrary.flatMap(rounded =>
		Arbitrary.all([minutesRoundingTo(rounded), minutesRoundingTo(rounded)]),
	),
)

describe("formatEstimatedTimeRange properties", () => {
	it.prop("identical rounded ends collapse to one label", [sameRoundedPairArb], ([[min, max]]) => {
		const rounded = Math.round(min)

		expect(formatEstimatedTimeRange({ min, max })).toBe(
			formatEstimatedTimeMidpoint({ min: rounded, max: rounded }),
		)
	})
})

describe("slugify properties", () => {
	it.prop(
		"is idempotent and only emits empty or lowercase slug characters",
		[
			Arbitrary.array(
				Arbitrary.schema(Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 255 }))),
				{ maxLength: 40 },
			).pipe(Arbitrary.map(bytes => String.fromCharCode(...bytes))),
			Arbitrary.schema(Schema.String.check(Schema.isPattern(/^[\s\S]{0,40}$/u))),
		],
		([binary, grapheme]) => {
			for (const text of [binary, grapheme]) {
				const slug = slugify(text)
				expect(slugify(slug)).toBe(slug)
				expect(slug === "" || SLUG.test(slug)).toBe(true)
			}
		},
	)
})
