import { it } from "@effect/vitest"
import { Arbitrary, Option, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	AotrtNumberMessage,
	aotrtNumberStatus,
	AotrtNumberStatus,
	hasAnyAotrtNumber,
	initialAotrtNumber,
	solvedONumber,
	updateAotrtNumber,
} from "@/solvers/aotrt-number"
import { solveAotrtONumber } from "@/utils/aotrt-o-number"

const positiveArb = Arbitrary.schema(
	Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 999 })),
)

describe("updateAotrtNumber", () => {
	test("edits each input and resets both", () => {
		const m = updateAotrtNumber(initialAotrtNumber, AotrtNumberMessage.MChanged({ value: "7" }))
		const both = updateAotrtNumber(m, AotrtNumberMessage.TopTvNumberChanged({ value: "61" }))

		expect(hasAnyAotrtNumber(initialAotrtNumber)).toBe(false)
		expect(hasAnyAotrtNumber(m)).toBe(true)
		expect(both).toEqual({ m: "7", topTvNumber: "61" })
		expect(updateAotrtNumber(both, AotrtNumberMessage.Reset())).toBe(initialAotrtNumber)
	})
})

describe("aotrtNumberStatus", () => {
	it.prop("solves positive whole numbers", [positiveArb, positiveArb], ([m, top]) => {
		const result = solveAotrtONumber(m, top)
		const status = aotrtNumberStatus({ m: String(m), topTvNumber: String(top) })

		expect(status).toEqual(AotrtNumberStatus.Solved({ result }))
		expect(solvedONumber(status)).toEqual(Option.some(result.oNumber))
	})

	test("is invalid only when both inputs are filled", () => {
		expect(aotrtNumberStatus({ m: "0", topTvNumber: "" })).toEqual(AotrtNumberStatus.Incomplete())
		expect(aotrtNumberStatus({ m: "0", topTvNumber: "61" })).toEqual(AotrtNumberStatus.Invalid())
		expect(solvedONumber(AotrtNumberStatus.Invalid())).toEqual(Option.none())
	})
})
