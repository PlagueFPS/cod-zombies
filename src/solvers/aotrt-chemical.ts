import { Data, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import {
	AotrtChemicalSolution,
	decodeAotrtDiamondInput,
	solveAotrtChemical,
	type AotrtChemical,
} from "@/utils/aotrt-chemical"
import { decodeAotrtONumberString, type ONumber } from "@/utils/aotrt-o-number"

/** Raw input text. */
export const AotrtChemicalModel = Schema.Struct({
	top: Schema.String,
	left: Schema.String,
	oNumber: Schema.String,
})

export type AotrtChemicalModel = typeof AotrtChemicalModel.Type

export const initialAotrtChemical: AotrtChemicalModel = { top: "", left: "", oNumber: "" }

export const AotrtChemicalMessage = UiSchema.TaggedEnum({
	TopChanged: { value: Schema.String },
	LeftChanged: { value: Schema.String },
	ONumberChanged: { value: Schema.String },
	Reset: {},
})

export type AotrtChemicalMessage = typeof AotrtChemicalMessage.Type

export const updateAotrtChemical = (
	model: AotrtChemicalModel,
	message: AotrtChemicalMessage,
): AotrtChemicalModel =>
	AotrtChemicalMessage.match(message, {
		TopChanged: ({ value }): AotrtChemicalModel => ({ ...model, top: value }),
		LeftChanged: ({ value }) => ({ ...model, left: value }),
		ONumberChanged: ({ value }) => ({ ...model, oNumber: value }),
		Reset: () => initialAotrtChemical,
	})

export const hasAnyAotrtChemicalValue = ({ top, left, oNumber }: AotrtChemicalModel) =>
	top !== "" || left !== "" || oNumber !== ""

export const typedONumber = (model: AotrtChemicalModel) => decodeAotrtONumberString(model.oNumber)

export type AotrtChemicalStatus = Data.TaggedEnum<{
	NeedsDiamond: { readonly hasONumber: boolean }
	InvalidDiamond: {}
	WrongTvColor: {}
	MissingONumber: {}
	InvalidONumber: {}
	Solved: { readonly steps: readonly number[] }
}>

export const AotrtChemicalStatus = Data.taggedEnum<AotrtChemicalStatus>()

/** The O number saved for the session wins over one typed into this tool. */
export function aotrtChemicalStatus(
	chemical: AotrtChemical,
	model: AotrtChemicalModel,
	storedONumber: Option.Option<ONumber>,
): AotrtChemicalStatus {
	const oNumber = Option.orElse(storedONumber, () => typedONumber(model))

	if (model.top === "" || model.left === "") {
		return AotrtChemicalStatus.NeedsDiamond({ hasONumber: Option.isSome(oNumber) })
	}

	return decodeAotrtDiamondInput({ top: model.top, left: model.left }).pipe(
		Option.match({
			onNone: (): AotrtChemicalStatus => AotrtChemicalStatus.InvalidDiamond(),
			onSome: ({ top, left }) =>
				AotrtChemicalSolution.$match(solveAotrtChemical(chemical, top, left, oNumber), {
					WrongTvColor: (): AotrtChemicalStatus => AotrtChemicalStatus.WrongTvColor(),
					MissingONumber: () =>
						model.oNumber === ""
							? AotrtChemicalStatus.MissingONumber()
							: AotrtChemicalStatus.InvalidONumber(),
					Solved: ({ steps }) => AotrtChemicalStatus.Solved({ steps }),
				}),
		}),
	)
}
