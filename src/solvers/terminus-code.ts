import { Array as Arr, Data, Exit, Record as Rec, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { decodeTerminusCode } from "@/utils/validation-schemas"

export const TERMINUS_FIELDS = ["x", "y", "z"] as const

/** Raw input text for each value. */
export const TerminusModel = Schema.Struct({
	x: Schema.String,
	y: Schema.String,
	z: Schema.String,
})

export type TerminusModel = typeof TerminusModel.Type

export const initialTerminus: TerminusModel = { x: "", y: "", z: "" }

export const TerminusMessage = UiSchema.TaggedEnum({
	ValueChanged: { field: Schema.Literals(TERMINUS_FIELDS), value: Schema.String },
	Reset: {},
})

export type TerminusMessage = typeof TerminusMessage.Type

export const updateTerminus = (model: TerminusModel, message: TerminusMessage): TerminusModel =>
	TerminusMessage.match(message, {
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
