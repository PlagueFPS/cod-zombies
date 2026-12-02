import { it } from "@effect/vitest"
import { Arbitrary, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { numberStepper } from "@/solvers/number-stepper"

const valueArb = Arbitrary.schema(
	Schema.Int.check(Schema.isBetween({ minimum: -200, maximum: 200 })),
)

describe("numberStepper", () => {
	it.prop("keeps both steps inside the bounds", [valueArb], ([value]) => {
		const stepper = numberStepper(String(value), { min: 0, max: 99, step: 1 })

		expect(Number(stepper.decremented)).toBe(Math.min(99, Math.max(0, value - 1)))
		expect(Number(stepper.incremented)).toBe(Math.min(99, Math.max(0, value + 1)))
		expect(stepper.canDecrement).toBe(value > 0)
		expect(stepper.canIncrement).toBe(value < 99)
	})

	test.each(["", "  ", "abc"])("steps %j up to the minimum and never down", value => {
		expect(numberStepper(value, { min: 1, step: 1 })).toEqual({
			canDecrement: false,
			canIncrement: true,
			decremented: "1",
			incremented: "1",
		})
	})

	test("has no ceiling without a maximum", () => {
		expect(numberStepper("5000", { min: 1, step: 1 })).toMatchObject({
			canIncrement: true,
			incremented: "5001",
		})
	})
})
