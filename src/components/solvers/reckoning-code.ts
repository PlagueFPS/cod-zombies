import { cn } from "cn"
import { Array as Arr, Option, Schema, String as Str } from "effect"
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
import {
	availableLetters,
	ELEMENT_LETTERS,
	elementCode,
	matchElement,
} from "@/data/solvers/reckoning-elements"

const ElementMessage = UiSchema.TaggedEnum({
	ToggledLetter: { letter: Schema.String },
	PressedReset: {},
})

/** Turns the element initials found in Reckoning into the keypad code. */
export const ReckoningCode = Html.component({
	name: "ReckoningCode",
	/** The picked letters, in the order they were picked. */
	model: Schema.Array(Schema.String),
	message: ElementMessage,
	restore: false,
}).make({
	init: () => [],
	update: {
		ToggledLetter: ({ model: letters }, { letter }) => {
			if (letters.includes(letter)) return Arr.filter(letters, picked => picked !== letter)

			return availableLetters(letters).has(letter) ? [...letters, letter] : letters
		},
		PressedReset: () => [],
	},
	view: (h, letters) => {
		const element = matchElement(letters)
		const available = availableLetters(letters)

		return SolverCard(h, { class: cn("max-w-xl") }).children(
			SolverHeader(h, {
				title: "Element Keypad Code",
				description:
					"Select 1 or 2 element initials from your game to reveal the 3-digit atomic code.",
			}),
			CardContent(h, { class: cn("space-y-5 px-5") }).children(
				h.div
					.class(cn("mx-auto grid w-fit grid-cols-6 gap-2 sm:grid-cols-8"))
					.attrs({ role: "group", "aria-label": "Element initials" })
					.children(
						...Arr.map(ELEMENT_LETTERS, letter => {
							const picked = letters.includes(letter)
							const disabled = !picked && !available.has(letter)

							return Toggle(h, {
								variant: "outline",
								pressed: picked,
								disabled,
								onToggle: () => ElementMessage.ToggledLetter({ letter }),
								class: choiceClass(
									picked,
									cn(
										"size-10 font-mono text-base font-semibold uppercase sm:size-11",
										picked && "text-primary aria-pressed:text-primary",
										disabled && "opacity-30",
									),
								),
							})
								.attr("aria-label", `Select ${letter}`)
								.children(letter)
						}),
					),
				SolverResult(h, {
					tone: Option.isSome(element) ? "solved" : "idle",
					label: "Your Code",
					actions:
						letters.length > 0
							? [
									Option.isSome(element) &&
										CopyCodeButton(h, { props: { value: elementCode(element.value) } }),
									SolverResultReset(h).on("click", ElementMessage.PressedReset()),
								]
							: [],
					content: Option.match(element, {
						onSome: match =>
							h.div
								.class(cn("flex flex-col items-center gap-1 py-0.5 text-center"))
								.children(
									h.span
										.class(cn("text-xs font-medium tracking-wide text-muted-foreground capitalize"))
										.children(`${match.initials} · ${match.id}`),
									h.span
										.class(
											cn(
												"font-mono text-3xl font-bold tracking-[0.22em] text-foreground tabular-nums",
											),
										)
										.children(elementCode(match)),
								),
						onNone: () =>
							SolverPrompt(h).children(
								Option.match(Arr.head(letters), {
									onNone: () => "Pick the letter(s) of the periodic element.",
									onSome: letter =>
										`Selected ${Str.toUpperCase(letter)}. Pick the second letter if your element has two.`,
								}),
							),
					}),
				}),
			),
		)
	},
})
