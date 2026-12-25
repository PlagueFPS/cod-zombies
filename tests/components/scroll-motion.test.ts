import { it } from "@effect/vitest"
import { Arbitrary, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { loopPose, restingAt, RETURN_MS, returnPose } from "@/components/cards/scroll-motion"

const within = (minimum: number, maximum: number) =>
	Arbitrary.schema(Schema.Finite.check(Schema.isBetween({ minimum, maximum })))

const FRAME_MS = 16

describe("loopPose", () => {
	test("scrolls 140px in 10s, holds, fades back to the top, and starts over", () => {
		const at = (ms: number) => loopPose(ms, 0, -140)

		expect(at(0)).toEqual(restingAt(0))
		expect(at(5000)).toEqual({ y: -70, opacity: 1, edgeFade: 6 })
		expect(at(10_000)).toEqual(restingAt(-140))
		expect(at(11_799)).toEqual(restingAt(-140))
		expect(at(11_910)).toEqual({ y: -140, opacity: 0.25, edgeFade: 0 })
		expect(at(12_020)).toEqual({ y: 0, opacity: 0, edgeFade: 0 })
		expect(at(12_240)).toEqual(restingAt(0))
		expect(at(13_640 + 5000)).toEqual(at(5000))
	})

	it.prop(
		"never jumps while the text can be seen",
		[within(2, 600), within(0, 120_000)],
		([distance, ms]) => {
			const before = loopPose(ms, 0, -distance)
			const after = loopPose(ms + FRAME_MS, 0, -distance)

			if (Math.abs(after.y - before.y) > 1)
				expect(Math.min(before.opacity, after.opacity)).toBeLessThan(0.2)
			expect(after.y).toBeLessThanOrEqual(0)
			expect(after.y).toBeGreaterThanOrEqual(-distance)
			expect(after.edgeFade).toBeGreaterThanOrEqual(0)
			expect(after.edgeFade).toBeLessThanOrEqual(6)
		},
		{ arbitrary: { runs: 1000 } },
	)
})

describe("returnPose", () => {
	it.prop(
		"eases from where the text was to the top",
		[within(-600, 0), within(0, 1)],
		([y, opacity]) => {
			const from = { y, opacity, edgeFade: 6 }

			expect(returnPose(0, from, 0).y).toBeCloseTo(y)
			expect(returnPose(0, from, 0).opacity).toBeCloseTo(opacity)
			expect(returnPose(RETURN_MS, from, 0).y).toBeCloseTo(0)
			expect(returnPose(RETURN_MS, from, 0).opacity).toBeCloseTo(1)
		},
	)
})
