import { it } from "@effect/vitest"
import { Arbitrary, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	formatTerminusCode,
	hasAnyTerminusValue,
	initialTerminus,
	TerminusMessage,
	terminusStatus,
	TerminusStatus,
	updateTerminus,
} from "@/solvers/terminus-code"

const valueArb = Arbitrary.schema(Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 99 })))

describe("updateTerminus", () => {
	test("changes one field and resets them all", () => {
		const model = updateTerminus(
			initialTerminus,
			TerminusMessage.ValueChanged({ field: "y", value: "7" }),
		)

		expect(model).toEqual({ x: "", y: "7", z: "" })
		expect(hasAnyTerminusValue(model)).toBe(true)
		expect(updateTerminus(model, TerminusMessage.Reset())).toBe(initialTerminus)
		expect(hasAnyTerminusValue(initialTerminus)).toBe(false)
	})
})

describe("terminusStatus", () => {
	it.prop("solves every pair of digits", [valueArb, valueArb, valueArb], ([x, y, z]) => {
		const status = terminusStatus({ x: String(x), y: String(y), z: String(z) })

		expect(
			TerminusStatus.$is("Solved")(status) ? formatTerminusCode(status.answers) : undefined,
		).toBe(`${2 * x + 11}, ${2 * z + y - 5}, ${Math.abs(y + z - x)}`)
	})

	test("waits for all three values", () => {
		expect(terminusStatus({ x: "1", y: "", z: "3" })).toEqual(TerminusStatus.Incomplete())
	})

	test.each(["100", "-1", "1.5", "abc"])("rejects %s", value => {
		expect(terminusStatus({ x: value, y: "1", z: "1" })).toEqual(TerminusStatus.Invalid())
	})
})
