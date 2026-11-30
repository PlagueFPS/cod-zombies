import { Data, Option } from "effect"
import {
	decodeAotrtONumberInput,
	solveAotrtONumber,
	type AotrtONumberResult,
	type ONumber,
} from "@/utils/aotrt-o-number"

/** Raw input text. */
export interface AotrtNumberModel {
	readonly m: string
	readonly topTvNumber: string
}

export const initialAotrtNumber: AotrtNumberModel = { m: "", topTvNumber: "" }

export type AotrtNumberMessage = Data.TaggedEnum<{
	MChanged: { readonly value: string }
	TopTvNumberChanged: { readonly value: string }
	Reset: {}
}>

export const AotrtNumberMessage = Data.taggedEnum<AotrtNumberMessage>()

export const updateAotrtNumber = (
	model: AotrtNumberModel,
	message: AotrtNumberMessage,
): AotrtNumberModel =>
	AotrtNumberMessage.$match(message, {
		MChanged: ({ value }): AotrtNumberModel => ({ ...model, m: value }),
		TopTvNumberChanged: ({ value }) => ({ ...model, topTvNumber: value }),
		Reset: () => initialAotrtNumber,
	})

export const hasAnyAotrtNumber = ({ m, topTvNumber }: AotrtNumberModel) =>
	m !== "" || topTvNumber !== ""

export type AotrtNumberStatus = Data.TaggedEnum<{
	Incomplete: {}
	Invalid: {}
	Solved: { readonly result: AotrtONumberResult }
}>

export const AotrtNumberStatus = Data.taggedEnum<AotrtNumberStatus>()

export const aotrtNumberStatus = (model: AotrtNumberModel): AotrtNumberStatus =>
	decodeAotrtONumberInput(model).pipe(
		Option.match({
			onNone: () =>
				model.m !== "" && model.topTvNumber !== ""
					? AotrtNumberStatus.Invalid()
					: AotrtNumberStatus.Incomplete(),
			onSome: value =>
				AotrtNumberStatus.Solved({ result: solveAotrtONumber(value.m, value.topTvNumber) }),
		}),
	)

export const solvedONumber = (status: AotrtNumberStatus): Option.Option<ONumber> =>
	AotrtNumberStatus.$is("Solved")(status) ? Option.some(status.result.oNumber) : Option.none()
