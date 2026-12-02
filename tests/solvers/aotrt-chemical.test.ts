import { Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	AotrtChemicalMessage,
	aotrtChemicalStatus,
	AotrtChemicalStatus,
	hasAnyAotrtChemicalValue,
	initialAotrtChemical,
	typedONumber,
	updateAotrtChemical,
	type AotrtChemicalModel,
} from "@/solvers/aotrt-chemical"

const PHENOL = "1,3,5-Tera-Nitra-Phenol"

const statusOf = (model: Partial<AotrtChemicalModel>, stored: 4 | 5 | null = null) =>
	aotrtChemicalStatus(PHENOL, { ...initialAotrtChemical, ...model }, Option.fromNullOr(stored))

describe("updateAotrtChemical", () => {
	test("edits each input and resets them all", () => {
		const top = updateAotrtChemical(
			initialAotrtChemical,
			AotrtChemicalMessage.TopChanged({ value: "1" }),
		)

		const left = updateAotrtChemical(top, AotrtChemicalMessage.LeftChanged({ value: "7" }))
		const all = updateAotrtChemical(left, AotrtChemicalMessage.ONumberChanged({ value: "4" }))

		expect(hasAnyAotrtChemicalValue(initialAotrtChemical)).toBe(false)
		expect(hasAnyAotrtChemicalValue(top)).toBe(true)
		expect(all).toEqual({ top: "1", left: "7", oNumber: "4" })
		expect(typedONumber(all)).toEqual(Option.some(4))
		expect(updateAotrtChemical(all, AotrtChemicalMessage.Reset())).toBe(initialAotrtChemical)
	})
})

describe("aotrtChemicalStatus", () => {
	test("prompts for the diamond and says whether the O number is known", () => {
		expect(statusOf({ top: "1" })).toEqual(AotrtChemicalStatus.NeedsDiamond({ hasONumber: false }))
		expect(statusOf({ oNumber: "4" })).toEqual(
			AotrtChemicalStatus.NeedsDiamond({ hasONumber: true }),
		)
		expect(statusOf({}, 4)).toEqual(AotrtChemicalStatus.NeedsDiamond({ hasONumber: true }))
	})

	test("rejects bad diamonds before asking for the O number", () => {
		expect(statusOf({ top: "0", left: "7" })).toEqual(AotrtChemicalStatus.InvalidDiamond())
		expect(statusOf({ top: "2", left: "2" })).toEqual(AotrtChemicalStatus.WrongTvColor())
	})

	test("separates a missing O number from one the game cannot produce", () => {
		expect(statusOf({ top: "1", left: "7" })).toEqual(AotrtChemicalStatus.MissingONumber())
		expect(statusOf({ top: "1", left: "7", oNumber: "3" })).toEqual(
			AotrtChemicalStatus.InvalidONumber(),
		)
	})

	test("prefers the saved O number to the typed one", () => {
		const typed = { top: "1", left: "7", oNumber: "5" }

		expect(statusOf(typed)).toEqual(AotrtChemicalStatus.Solved({ steps: [23, 21, 14] }))
		expect(statusOf(typed, 4)).toEqual(AotrtChemicalStatus.Solved({ steps: [24, 22, 15] }))
	})
})
