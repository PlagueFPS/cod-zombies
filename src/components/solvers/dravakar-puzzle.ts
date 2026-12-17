import { cn } from "cn"
import { Array as Arr, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Check } from "lucide"
import { Icon } from "@/components/icons/icon"
import {
	choiceClass,
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverPrompt,
	SolverResult,
} from "@/components/solvers/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Toggle } from "@/components/ui/toggle"
import {
	DRAVAKAR_PUZZLE_QUOTES,
	formatDravakarSwitchSolution,
} from "@/data/solvers/dravakar-puzzle"

const QuoteId = Schema.Literals(Arr.map(DRAVAKAR_PUZZLE_QUOTES, ({ id }) => id))

const PhraseMessage = UiSchema.TaggedEnum({
	ToggledPhrase: { id: QuoteId, pressed: Schema.Boolean },
})

/** Turns the phrase Dravakar says into how many times to flip each switch. */
export const DravakarPuzzle = Html.component({
	name: "DravakarPuzzle",
	model: Schema.Struct({ selected: Schema.Option(QuoteId) }),
	message: PhraseMessage,
	restore: false,
}).make({
	init: () => ({ selected: Option.none() }),
	update: {
		ToggledPhrase: ($, { id, pressed }) =>
			$.evolve({ selected: pressed ? Option.some(id) : Option.none() }),
	},
	view: (h, { selected }) =>
		SolverCard(h, { class: cn("max-w-2xl") }).children(
			SolverHeader(h, {
				title: "Dravakar Phrase Solver",
				description:
					"Select the phrase you heard to reveal how many times to interact with each switch.",
			}),
			CardContent(h, { class: cn("space-y-4 px-5") }).children(
				h.div
					.class(cn("grid gap-2"))
					.attrs({ role: "group", "aria-label": "Phrases you can hear" })
					.children(
						...Arr.map(DRAVAKAR_PUZZLE_QUOTES, ({ id, quote }) => {
							const picked = Option.contains(selected, id)

							return Toggle(h, {
								variant: "outline",
								pressed: picked,
								onToggle: pressed => PhraseMessage.ToggledPhrase({ id, pressed }),
								class: choiceClass(
									picked,
									cn(
										"h-auto w-full items-center justify-between gap-3 px-3.5 py-3 text-left text-sm leading-snug font-normal whitespace-normal active:scale-[0.99]",
										picked && "text-foreground",
									),
								),
							}).children(
								h.span.class(cn("flex-1 text-pretty")).children(`“${quote}”`),
								h.span
									.class(
										cn(
											"flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
											picked
												? "border-primary bg-primary text-primary-foreground"
												: "border-border/80 bg-transparent",
										),
									)
									.attr("aria-hidden", "true")
									.children(picked && Icon(h, Check, cn("size-3"))),
							)
						}),
					),
				Option.match(
					Option.flatMap(selected, id =>
						Arr.findFirst(DRAVAKAR_PUZZLE_QUOTES, quote => quote.id === id),
					),
					{
						onNone: () =>
							SolverResult(h, {
								content: SolverPrompt(h).children(
									"Choose a phrase above to see how many times to flip each switch.",
								),
							}).key("prompt"),
						onSome: ({ presses }) => {
							const solution = formatDravakarSwitchSolution(presses)

							return SolverResult(h, {
								tone: "solved",
								label: "Switch Interactions",
								actions: [
									CopyCodeButton(h, { props: { value: solution, label: "Copy switch order" } }),
								],
								content: h.p
									.class(cn("text-center text-base font-medium text-foreground tabular-nums"))
									.children(
										h.span.class(cn("text-muted-foreground")).children("Solution:"),
										" ",
										h.span.class(cn("font-semibold")).children(solution),
									),
							}).key("solution")
						},
					},
				),
			),
		),
})
