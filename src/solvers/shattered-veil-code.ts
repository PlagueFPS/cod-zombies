import { Data, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { chalkboardCodes, codeWords, type ChalkboardLetters } from "@/data/shattered-veil-codes"

export const LETTER_GROUPS = [
	"E",
	"BCDEF",
	"OSTUHJLD",
	"AIOUY",
] as const satisfies readonly ChalkboardLetters[]

export const ChalkboardModel = Schema.Struct({
	codeWord: Schema.Option(Schema.Literals(codeWords)),
	letterGroup: Schema.Option(Schema.Literals(LETTER_GROUPS)),
})

export type ChalkboardModel = typeof ChalkboardModel.Type

export const initialChalkboard: ChalkboardModel = {
	codeWord: Option.none(),
	letterGroup: Option.none(),
}

export const ChalkboardMessage = UiSchema.TaggedEnum({
	CodeWordToggled: { codeWord: Schema.Literals(codeWords), pressed: Schema.Boolean },
	LetterGroupToggled: { letterGroup: Schema.Literals(LETTER_GROUPS), pressed: Schema.Boolean },
	Reset: {},
})

export type ChalkboardMessage = typeof ChalkboardMessage.Type

export const updateChalkboard = (
	model: ChalkboardModel,
	message: ChalkboardMessage,
): ChalkboardModel =>
	ChalkboardMessage.match(message, {
		CodeWordToggled: ({ codeWord, pressed }): ChalkboardModel => ({
			...model,
			codeWord: pressed ? Option.some(codeWord) : Option.none(),
		}),
		LetterGroupToggled: ({ letterGroup, pressed }) => ({
			...model,
			letterGroup: pressed ? Option.some(letterGroup) : Option.none(),
		}),
		Reset: () => initialChalkboard,
	})

export type ChalkboardStatus = Data.TaggedEnum<{
	Empty: {}
	NeedsLetterGroup: {}
	NeedsCodeWord: {}
	Solved: { readonly code: string }
}>

export const ChalkboardStatus = Data.taggedEnum<ChalkboardStatus>()

export const chalkboardStatus = ({ codeWord, letterGroup }: ChalkboardModel): ChalkboardStatus =>
	Option.match(codeWord, {
		onNone: () =>
			Option.isSome(letterGroup) ? ChalkboardStatus.NeedsCodeWord() : ChalkboardStatus.Empty(),
		onSome: word =>
			Option.match(letterGroup, {
				onNone: () => ChalkboardStatus.NeedsLetterGroup(),
				onSome: group => ChalkboardStatus.Solved({ code: String(chalkboardCodes[group][word]) }),
			}),
	})
