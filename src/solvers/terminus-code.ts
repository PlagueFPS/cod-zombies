import { Array as Arr, Data, Exit, Record as Rec } from "effect"
import { decodeTerminusCode } from "@/utils/validation-schemas"

export const TERMINUS_FIELDS = ["x", "y", "z"] as const

export type TerminusField = (typeof TERMINUS_FIELDS)[number]

/** Raw input text for each value. */
export type TerminusModel = Readonly<Record<TerminusField, string>>

export const initialTerminus: TerminusModel = { x: "", y: "", z: "" }

export type TerminusMessage = Data.TaggedEnum<{
	ValueChanged: { readonly field: TerminusField; readonly value: string }
	Reset: {}
}>

export const TerminusMessage = Data.taggedEnum<TerminusMessage>()

export const updateTerminus = (model: TerminusModel, message: TerminusMessage): TerminusModel =>
	TerminusMessage.$match(message, {
		ValueChanged: ({ field, value }): TerminusModel => ({ ...model, [field]: value }),
		Reset: () => initialTerminus,
	})

export interface TerminusAnswer {
	readonly key: string
	readonly formula: string
	readonly value: number
}

export type TerminusStatus = Data.TaggedEnum<{
	Incomplete: {}
	Invalid: {}
	Solved: { readonly answers: readonly TerminusAnswer[] }
}>

export const TerminusStatus = Data.taggedEnum<TerminusStatus>()

export const hasAnyTerminusValue = (model: TerminusModel) =>
	Arr.some(Rec.values(model), value => value !== "")

export function terminusStatus(model: TerminusModel): TerminusStatus {
	if (Arr.some(Rec.values(model), value => value === "")) return TerminusStatus.Incomplete()

	return Exit.match(decodeTerminusCode(model), {
		onFailure: (): TerminusStatus => TerminusStatus.Invalid(),
		onSuccess: ({ x, y, z }) =>
			TerminusStatus.Solved({
				answers: [
					{ key: "eq1", formula: "2X + 11", value: 2 * x + 11 },
					{ key: "eq2", formula: "2Z + Y - 5", value: 2 * z + y - 5 },
					{ key: "eq3", formula: "|Y + Z - X|", value: Math.abs(y + z - x) },
				],
			}),
	})
}

export const formatTerminusCode = (answers: readonly TerminusAnswer[]) =>
	Arr.join(
		Arr.map(answers, answer => String(answer.value)),
		", ",
	)
