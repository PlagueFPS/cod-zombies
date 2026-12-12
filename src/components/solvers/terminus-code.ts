import { Array as Arr, String as Str } from "effect"
import { Html } from "effect/ui/html"
import {
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverNumberField,
	SolverPrompt,
	SolverResult,
	SolverResultReset,
	type SolverResultTone,
} from "@/components/solvers/solver-primitives"
import { CardContent } from "@/components/ui/card"
import {
	formatTerminusCode,
	hasAnyTerminusValue,
	initialTerminus,
	TERMINUS_FIELDS,
	TerminusMessage,
	TerminusModel,
	terminusStatus,
	TerminusStatus,
	updateTerminus,
} from "@/solvers/terminus-code"

const statusTones = {
	Incomplete: "idle",
	Invalid: "error",
	Solved: "solved",
} satisfies Record<TerminusStatus["_tag"], SolverResultTone>

/** Works out the Terminus terminal code from its X, Y and Z values. */
export const TerminusCode = Html.component({
	name: "TerminusCode",
	model: TerminusModel,
	message: TerminusMessage,
	restore: false,
}).make({
	init: () => initialTerminus,
	update: ($, message) => updateTerminus($.model, message),
	view: (h, values) => {
		const status = terminusStatus(values)

		return SolverCard(h, { class: "max-w-md" }).children(
			SolverHeader(h, {
				title: "Terminus Terminal Code",
				description: "Enter the X, Y, and Z values from the sticky notes and chalkboard.",
			}),
			CardContent(h, { class: "space-y-4 px-5" }).children(
				h.div.class("grid grid-cols-3 gap-3").children(
					...Arr.map(TERMINUS_FIELDS, field =>
						SolverNumberField(h, {
							id: field,
							name: field,
							title: field,
							label: Str.toUpperCase(field),
							value: values[field],
							onUpdate: value => TerminusMessage.ValueChanged({ field, value }),
							placeholder: "00",
							max: 99,
						}),
					),
				),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Your Code",
					actions: hasAnyTerminusValue(values)
						? [
								TerminusStatus.$is("Solved")(status) &&
									CopyCodeButton(h, { props: { value: formatTerminusCode(status.answers) } }),
								SolverResultReset(h).on("click", TerminusMessage.Reset()),
							]
						: [],
					content: TerminusStatus.$match(status, {
						Incomplete: () => SolverPrompt(h).children("Enter your X, Y, and Z values above."),
						Invalid: () =>
							SolverPrompt(h, { class: "text-destructive" }).children(
								"Enter positive 1 or 2 digit whole numbers (0–99).",
							),
						Solved: ({ answers }) =>
							h.div
								.class("grid grid-cols-3 gap-2")
								.children(
									...Arr.map(answers, ({ formula, value }) =>
										h.div
											.class(
												"flex flex-col items-center rounded-lg border border-border/60 bg-background/70 px-2 py-2 dark:bg-background/40",
											)
											.children(
												h.span
													.class("font-mono text-[10px] text-muted-foreground")
													.children(formula),
												h.span
													.class("font-mono text-2xl font-bold text-foreground tabular-nums")
													.children(String(value)),
											),
									),
								),
					}),
				}),
			),
		)
	},
})
