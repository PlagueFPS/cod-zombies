import { Data, Option } from "effect"
import {
	AotrtChemicalSolution,
	decodeAotrtDiamondInput,
	solveAotrtChemical,
	type AotrtChemical,
} from "@/utils/aotrt-chemical"
import { decodeAotrtONumberString, type ONumber } from "@/utils/aotrt-o-number"

/** Raw input text. */
export interface AotrtChemicalModel {
	readonly top: string
	readonly left: string
	readonly oNumber: string
}

export const initialAotrtChemical: AotrtChemicalModel = { top: "", left: "", oNumber: "" }

export type AotrtChemicalMessage = Data.TaggedEnum<{
	TopChanged: { readonly value: string }
	LeftChanged: { readonly value: string }
	ONumberChanged: { readonly value: string }
	Reset: {}
}>

export const AotrtChemicalMessage = Data.taggedEnum<AotrtChemicalMessage>()

export const updateAotrtChemical = (
	model: AotrtChemicalModel,
	message: AotrtChemicalMessage,
): AotrtChemicalModel =>
	AotrtChemicalMessage.$match(message, {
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
