import { cn } from "cn"
import { Data, Option, Schema } from "effect"
import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { SaveAotrtONumber } from "@/components/solvers/aotrt-o-number-storage"
import {
	PositiveWholeNumber,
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
	type AotrtONumberResult,
	type AotrtTvColorRow,
	solveAotrtONumber,
} from "@/data/solvers/aotrt-o-number"

/** What each input holds, as typed. */
const NumberModel = Schema.Struct({ m: Schema.String, topTvNumber: Schema.String })

type NumberModel = typeof NumberModel.Type

const NumberMessage = UiSchema.TaggedEnum({
	ChangedValue: { field: Schema.Literals(["m", "topTvNumber"]), value: Schema.String },
	PressedReset: {},
})

type NumberStatus = Data.TaggedEnum<{
	Incomplete: {}
	Invalid: {}
	Solved: { readonly result: AotrtONumberResult }
}>

const NumberStatus = Data.taggedEnum<NumberStatus>()

const EMPTY: NumberModel = { m: "", topTvNumber: "" }

const decodeNumbers = Schema.decodeOption(
	Schema.Struct({ m: PositiveWholeNumber, topTvNumber: PositiveWholeNumber }),
)

const statusOf = (model: NumberModel): NumberStatus =>
	decodeNumbers(model).pipe(
		Option.match({
			onNone: () =>
				model.m !== "" && model.topTvNumber !== ""
					? NumberStatus.Invalid()
					: NumberStatus.Incomplete(),
			onSome: ({ m, topTvNumber }) =>
				NumberStatus.Solved({ result: solveAotrtONumber(m, topTvNumber) }),
		}),
	)

const tvColorLabels: Record<AotrtTvColorRow, string> = {
	top: "Top",
	middle: "Middle",
	bottom: "Bottom",
}

const statusTones = {
	Incomplete: "idle",
	Invalid: "error",
	Solved: "solved",
} satisfies Record<NumberStatus["_tag"], SolverResultTone>

/** Finds the O number and TV color of Attack of the Radioactive Thing, and saves the O number for the chemical tools. */
export const AotrtNumberTool = Html.component({
	name: "AotrtNumberTool",
	model: NumberModel,
	message: NumberMessage,
	restore: false,
}).make({
	init: () => EMPTY,
	update: {
		ChangedValue: ($, { field, value }) => {
			const values = { ...$.model, [field]: value }
			const status = statusOf(values)

			return NumberStatus.$is("Solved")(status)
				? $.set(values).run(
						SaveAotrtONumber.make({ oNumber: status.result.oNumber }).pipe(Command.asNoop),
					)
				: values
		},
		PressedReset: () => EMPTY,
	},
	view: (h, values) => {
		const status = statusOf(values)

		return SolverCard(h, { class: cn("max-w-md") }).children(
			SolverHeader(h, {
				title: "Get your O Number and TV Color",
				description: "Enter the M number from the lab and the top number on Elvira’s TV.",
			}),
			CardContent(h, { class: cn("space-y-4 px-5") }).children(
				h.div.class(cn("grid grid-cols-2 gap-3")).children(
					SolverNumberField(h, {
						id: "aotrt-m",
						name: "m",
						title: "M number",
						label: "M number",
						value: values.m,
						onUpdate: value => NumberMessage.ChangedValue({ field: "m", value }),
						placeholder: "7",
						min: 1,
					}),
					SolverNumberField(h, {
						id: "aotrt-top-tv-number",
						name: "topTvNumber",
						title: "Top TV number",
						label: "Top TV number",
						value: values.topTvNumber,
						onUpdate: value => NumberMessage.ChangedValue({ field: "topTvNumber", value }),
						placeholder: "61",
						min: 1,
					}),
				),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Result",
					actions:
						values.m !== "" || values.topTvNumber !== ""
							? [SolverResultReset(h).on("click", NumberMessage.PressedReset())]
							: [],
					content: NumberStatus.$match(status, {
						Incomplete: () => SolverPrompt(h).children("Enter your M and top TV numbers"),
						Invalid: () => SolverPrompt(h).children("Enter positive whole numbers"),
						Solved: ({ result }) =>
							h.div
								.class(cn("grid grid-cols-2 gap-2.5 text-center"))
								.children(
									h.div
										.class(
											cn(
												"rounded-lg border border-border/60 bg-background/70 px-3 py-2.5 dark:bg-background/40",
											),
										)
										.children(
											h.p
												.class(cn("text-xs font-medium text-muted-foreground"))
												.children(
													"O number",
													h.span.class(cn("sr-only")).children(" = "),
													h.span
														.class(
															cn(
																"mt-0.5 block font-mono text-2xl font-bold text-foreground tabular-nums",
															),
														)
														.children(String(result.oNumber)),
												),
										),
									h.div
										.class(
											cn(
												"rounded-lg border border-border/60 bg-background/70 px-3 py-2.5 dark:bg-background/40",
											),
										)
										.children(
											h.p
												.class(cn("text-xs font-medium text-muted-foreground"))
												.children(
													"TV Color",
													h.span.class(cn("sr-only")).children(" = "),
													h.span
														.class(cn("mt-0.5 block text-2xl font-bold text-foreground"))
														.children(tvColorLabels[result.tvColor.row]),
												),
										),
								),
					}),
				}),
			),
		)
	},
})
