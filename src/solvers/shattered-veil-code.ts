import { Data, Option } from "effect"
import { chalkboardCodes, type ChalkboardLetters, type Code } from "@/data/shattered-veil-codes"

export const LETTER_GROUPS = [
	"E",
	"BCDEF",
	"OSTUHJLD",
	"AIOUY",
] as const satisfies readonly ChalkboardLetters[]

export interface ChalkboardModel {
	readonly codeWord: Option.Option<Code>
	readonly letterGroup: Option.Option<ChalkboardLetters>
}

export const initialChalkboard: ChalkboardModel = {
	codeWord: Option.none(),
	letterGroup: Option.none(),
}

export type ChalkboardMessage = Data.TaggedEnum<{
	CodeWordToggled: { readonly codeWord: Code; readonly pressed: boolean }
	LetterGroupToggled: { readonly letterGroup: ChalkboardLetters; readonly pressed: boolean }
	Reset: {}
}>

export const ChalkboardMessage = Data.taggedEnum<ChalkboardMessage>()

export const updateChalkboard = (
	model: ChalkboardModel,
	message: ChalkboardMessage,
): ChalkboardModel =>
	ChalkboardMessage.$match(message, {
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
