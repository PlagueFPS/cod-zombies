import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Option } from "effect"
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
import { codeWords } from "@/data/shattered-veil-codes"
import {
	ChalkboardMessage,
	ChalkboardModel,
	chalkboardStatus,
	ChalkboardStatus,
	initialChalkboard,
	LETTER_GROUPS,
	updateChalkboard,
} from "@/solvers/shattered-veil-code"

/** Turns the code word and chalkboard letters of Shattered Veil into the keypad code. */
export const ShatteredVeilCode = Html.component({
	name: "ShatteredVeilCode",
	model: ChalkboardModel,
	message: ChalkboardMessage,
	restore: false,
}).make({
	init: () => initialChalkboard,
	update: ($, message) => updateChalkboard($.model, message),
	view: (h, model) => {
		const status = chalkboardStatus(model)

		return SolverCard(h, { class: "max-w-lg" }).children(
			SolverHeader(h, {
				title: "Keypad Code Generator",
				description: "Select your code word and top-left chalkboard letter group.",
			}),
			CardContent(h, { class: "space-y-5 px-5" }).children(
				ChoiceGroup(h, {
					title: "Code Words",
					choices: codeWords,
					picked: model.codeWord,
					onToggle: (codeWord, pressed) => ChalkboardMessage.CodeWordToggled({ codeWord, pressed }),
				}),
				ChoiceGroup(h, {
					title: "Letter Groups",
					choices: LETTER_GROUPS,
					picked: model.letterGroup,
					onToggle: (letterGroup, pressed) =>
						ChalkboardMessage.LetterGroupToggled({ letterGroup, pressed }),
				}),
				SolverResult(h, {
					tone: ChalkboardStatus.$is("Solved")(status) ? "solved" : "idle",
					label: "Your Code",
					actions: ChalkboardStatus.$is("Empty")(status)
						? []
						: [
								ChalkboardStatus.$is("Solved")(status) &&
									CopyCodeButton(h, { props: { value: status.code } }),
								SolverResultReset(h).on("click", ChalkboardMessage.Reset()),
							],
					content: ChalkboardStatus.$match(status, {
						Empty: () => SolverPrompt(h).children("Select one option from each group."),
						NeedsLetterGroup: () =>
							SolverPrompt(h).children("Now select your chalkboard letter group."),
						NeedsCodeWord: () => SolverPrompt(h).children("Now select your code word."),
						Solved: ({ code }) =>
							h.div
								.class("flex items-center justify-center py-1")
								.children(
									h.code
										.class(
											"font-mono text-3xl font-bold tracking-[0.22em] text-foreground tabular-nums",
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
	h.div.class("space-y-2").children(
		h.h3
			.class("text-xs font-semibold tracking-wider text-muted-foreground uppercase")
			.children(title),
		h.div.class("grid grid-cols-2 gap-2").children(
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
