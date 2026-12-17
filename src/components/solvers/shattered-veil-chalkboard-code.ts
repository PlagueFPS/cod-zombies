import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Data, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
	choiceClass,
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverPrompt,
	SolverResult,
	SolverResultReset,
} from "@/components/solvers/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Toggle } from "@/components/ui/toggle"
import { chalkboardCodes, codeWords, letterGroups } from "@/data/solvers/shattered-veil-codes"

const CodeWord = Schema.Literals(codeWords)

const LetterGroup = Schema.Literals(letterGroups)

const ChalkboardModel = Schema.Struct({
	codeWord: Schema.Option(CodeWord),
	letterGroup: Schema.Option(LetterGroup),
})

type ChalkboardModel = typeof ChalkboardModel.Type

const ChalkboardMessage = UiSchema.TaggedEnum({
	ToggledCodeWord: { codeWord: CodeWord, pressed: Schema.Boolean },
	ToggledLetterGroup: { letterGroup: LetterGroup, pressed: Schema.Boolean },
	PressedReset: {},
})

type ChalkboardStatus = Data.TaggedEnum<{
	Empty: {}
	NeedsLetterGroup: {}
	NeedsCodeWord: {}
	Solved: { readonly code: string }
}>

const ChalkboardStatus = Data.taggedEnum<ChalkboardStatus>()

const statusOf = ({ codeWord, letterGroup }: ChalkboardModel): ChalkboardStatus =>
	Option.match(codeWord, {
		onNone: () =>
			Option.isSome(letterGroup) ? ChalkboardStatus.NeedsCodeWord() : ChalkboardStatus.Empty(),
		onSome: word =>
			Option.match(letterGroup, {
				onNone: () => ChalkboardStatus.NeedsLetterGroup(),
				onSome: group => ChalkboardStatus.Solved({ code: String(chalkboardCodes[group][word]) }),
			}),
	})

const NOTHING_PICKED: ChalkboardModel = { codeWord: Option.none(), letterGroup: Option.none() }

/** Turns the code word and chalkboard letters of Shattered Veil into the keypad code. */
export const ShatteredVeilCode = Html.component({
	name: "ShatteredVeilCode",
	model: ChalkboardModel,
	message: ChalkboardMessage,
	restore: false,
}).make({
	init: () => NOTHING_PICKED,
	update: {
		ToggledCodeWord: ($, { codeWord, pressed }) =>
			$.evolve({ codeWord: pressed ? Option.some(codeWord) : Option.none() }),
		ToggledLetterGroup: ($, { letterGroup, pressed }) =>
			$.evolve({ letterGroup: pressed ? Option.some(letterGroup) : Option.none() }),
		PressedReset: () => NOTHING_PICKED,
	},
	view: (h, model) => {
		const status = statusOf(model)

		return SolverCard(h, { class: cn("max-w-lg") }).children(
			SolverHeader(h, {
				title: "Keypad Code Generator",
				description: "Select your code word and top-left chalkboard letter group.",
			}),
			CardContent(h, { class: cn("space-y-5 px-5") }).children(
				ChoiceGroup(h, {
					title: "Code Words",
					choices: codeWords,
					picked: model.codeWord,
					onToggle: (codeWord, pressed) => ChalkboardMessage.ToggledCodeWord({ codeWord, pressed }),
				}),
				ChoiceGroup(h, {
					title: "Letter Groups",
					choices: letterGroups,
					picked: model.letterGroup,
					onToggle: (letterGroup, pressed) =>
						ChalkboardMessage.ToggledLetterGroup({ letterGroup, pressed }),
				}),
				SolverResult(h, {
					tone: ChalkboardStatus.$is("Solved")(status) ? "solved" : "idle",
					label: "Your Code",
					actions: ChalkboardStatus.$is("Empty")(status)
						? []
						: [
								ChalkboardStatus.$is("Solved")(status) &&
									CopyCodeButton(h, { props: { value: status.code } }),
								SolverResultReset(h).on("click", ChalkboardMessage.PressedReset()),
							],
					content: ChalkboardStatus.$match(status, {
						Empty: () => SolverPrompt(h).children("Select one option from each group."),
						NeedsLetterGroup: () =>
							SolverPrompt(h).children("Now select your chalkboard letter group."),
						NeedsCodeWord: () => SolverPrompt(h).children("Now select your code word."),
						Solved: ({ code }) =>
							h.div
								.class(cn("flex items-center justify-center py-1"))
								.children(
									h.code
										.class(
											cn(
												"font-mono text-3xl font-bold tracking-[0.22em] text-foreground tabular-nums",
											),
										)
										.children(code),
								),
					}),
				}),
			),
		)
	},
})

interface ChoiceGroupOptions<M, Choice extends string> {
	readonly title: string
	readonly choices: ReadonlyArray<Choice>
	readonly picked: Option.Option<Choice>
	readonly onToggle: (choice: Choice, pressed: boolean) => M
}

const ChoiceGroup = <M, Choice extends string>(
	h: HtmlTypes.H<M>,
	{ title, choices, picked, onToggle }: ChoiceGroupOptions<M, Choice>,
) =>
	h.div.class(cn("space-y-2")).children(
		h.h3
			.class(cn("text-xs font-semibold tracking-wider text-muted-foreground uppercase"))
			.children(title),
		h.div.class(cn("grid grid-cols-2 gap-2")).children(
			...Arr.map(choices, choice => {
				const isPicked = Option.contains(picked, choice)

				return Toggle(h, {
					variant: "outline",
					pressed: isPicked,
					onToggle: pressed => onToggle(choice, pressed),
					class: choiceClass(
						isPicked,
						cn(
							"h-10 w-full font-mono text-sm font-semibold tracking-wider",
							isPicked && "text-primary aria-pressed:text-primary",
						),
					),
				}).children(choice)
			}),
		),
	)
