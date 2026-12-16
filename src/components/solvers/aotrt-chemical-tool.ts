import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Data, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Component, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { SaveAotrtONumber, SavedAotrtONumber } from "@/components/solvers/aotrt-o-number-storage"
import {
	CopyCodeButton,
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
	AotrtChemical,
	AotrtChemicalSolution,
	solveAotrtChemical,
} from "@/data/solvers/aotrt-chemical"
import { decodeAotrtONumberString, type ONumber } from "@/data/solvers/aotrt-o-number"
import { slugify } from "@/utils/format"

const ChemicalModel = Schema.Struct({
	top: Schema.String,
	left: Schema.String,
	oNumber: Schema.String,
})

type ChemicalModel = typeof ChemicalModel.Type

const ChemicalMessage = UiSchema.TaggedEnum({
	ChangedValue: { field: Schema.Literals(["top", "left", "oNumber"]), value: Schema.String },
	PressedReset: {},
})

type ChemicalStatus = Data.TaggedEnum<{
	NeedsDiamond: { readonly hasONumber: boolean }
	InvalidDiamond: {}
	WrongTvColor: {}
	MissingONumber: {}
	InvalidONumber: {}
	Solved: { readonly steps: ReadonlyArray<number> }
}>

const ChemicalStatus = Data.taggedEnum<ChemicalStatus>()

const EMPTY = { top: "", left: "", oNumber: "" }

const decodeDiamond = Schema.decodeOption(
	Schema.Struct({ top: PositiveWholeNumber, left: PositiveWholeNumber }),
)

/** The saved O number wins over one typed here. */
const statusOf = (
	chemical: AotrtChemical,
	{ top, left, oNumber: typed }: ChemicalModel,
	savedONumber: Option.Option<ONumber>,
): ChemicalStatus => {
	const oNumber = Option.orElse(savedONumber, () => decodeAotrtONumberString(typed))

	if (top === "" || left === "")
		return ChemicalStatus.NeedsDiamond({ hasONumber: Option.isSome(oNumber) })

	return decodeDiamond({ top, left }).pipe(
		Option.match({
			onNone: (): ChemicalStatus => ChemicalStatus.InvalidDiamond(),
			onSome: diamond =>
				AotrtChemicalSolution.$match(
					solveAotrtChemical(chemical, diamond.top, diamond.left, oNumber),
					{
						WrongTvColor: (): ChemicalStatus => ChemicalStatus.WrongTvColor(),
						MissingONumber: () =>
							typed === "" ? ChemicalStatus.MissingONumber() : ChemicalStatus.InvalidONumber(),
						Solved: ({ steps }) => ChemicalStatus.Solved({ steps }),
					},
				),
		}),
	)
}

const statusTones = {
	NeedsDiamond: "idle",
	InvalidDiamond: "warning",
	WrongTvColor: "warning",
	MissingONumber: "idle",
	InvalidONumber: "idle",
	Solved: "solved",
} satisfies Record<ChemicalStatus["_tag"], SolverResultTone>

/**
 * The steps at one chemical station of Attack of the Radioactive Thing. It asks for the O number
 * only until one is saved, here or in the number tool.
 */
export const AotrtChemicalToolNoDeps = Html.component({
	name: "AotrtChemicalTool",
	props: Schema.Struct({ chemical: AotrtChemical }),
	model: ChemicalModel,
	message: ChemicalMessage,
	restore: false,
	queries: { savedONumber: { query: SavedAotrtONumber, args: () => ({}) } },
}).make({
	init: () => EMPTY,
	update: {
		ChangedValue: ($, { field, value }) => {
			const next = $.set({ ...$.model, [field]: value })
			const typed = field === "oNumber" ? decodeAotrtONumberString(value) : Option.none()
			const saved = Option.flatten(AsyncResult.value($.queries.savedONumber))

			return Option.isSome(typed) && Option.isNone(saved)
				? next.run(SaveAotrtONumber.make({ oNumber: typed.value }))
				: next
		},
		PressedReset: $ => $.evolve(EMPTY),
	},
	view: (h, model) => {
		const { chemical } = h.props
		const savedONumber = Option.flatten(AsyncResult.value(h.queries.savedONumber))
		const status = statusOf(chemical, model, savedONumber)
		const idPrefix = `aotrt-${slugify(chemical)}`
		const asksONumber = Option.isNone(savedONumber)

		return SolverCard(h, { class: "max-w-md" }).children(
			SolverHeader(h, { title: "Chemical station numbers", badge: chemical }),
			CardContent(h, { class: "space-y-4 px-5" }).children(
				h.div.class(asksONumber ? "grid grid-cols-3 gap-3" : "grid grid-cols-2 gap-3").children(
					asksONumber &&
						SolverNumberField(h, {
							id: `${idPrefix}-o`,
							name: "oNumber",
							title: "O number",
							label: "O number",
							value: model.oNumber,
							onUpdate: value => ChemicalMessage.ChangedValue({ field: "oNumber", value }),
							placeholder: "4",
							min: 1,
						}).key("oNumber"),
					SolverNumberField(h, {
						id: `${idPrefix}-top`,
						name: "top",
						title: "Top",
						label: "Top",
						value: model.top,
						onUpdate: value => ChemicalMessage.ChangedValue({ field: "top", value }),
						placeholder: "8",
						min: 1,
					}).key("top"),
					SolverNumberField(h, {
						id: `${idPrefix}-left`,
						name: "left",
						title: "Left",
						label: "Left",
						value: model.left,
						onUpdate: value => ChemicalMessage.ChangedValue({ field: "left", value }),
						placeholder: "1",
						min: 1,
					}).key("left"),
				),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Steps",
					actions:
						model.top !== "" || model.left !== "" || model.oNumber !== ""
							? [
									ChemicalStatus.$is("Solved")(status) &&
										CopyCodeButton(h, {
											props: {
												value: Arr.join(Arr.map(status.steps, String), ", "),
												label: "Copy chemical steps",
											},
										}),
									SolverResultReset(h).on("click", ChemicalMessage.PressedReset()),
								]
							: [],
					content: statusContent(h, status),
				}),
			),
		)
	},
})

export const AotrtChemicalTool = AotrtChemicalToolNoDeps.pipe(
	Component.provide([SavedAotrtONumber.layer, SaveAotrtONumber.layer]),
)

const statusContent = <M>(h: HtmlTypes.H<M>, status: ChemicalStatus) =>
	ChemicalStatus.$match(status, {
		NeedsDiamond: ({ hasONumber }) =>
			SolverPrompt(h).children(
				hasONumber
					? "Enter the Top and Left numbers from the Acetaldehyde diamond"
					: "Enter your O number and the Top and Left diamond numbers",
			),
		InvalidDiamond: () => SolverPrompt(h).children("Enter positive whole numbers"),
		WrongTvColor: () =>
			SolverPrompt(h, { class: "text-warning-foreground" }).children(
				"Those numbers are not on the Acetaldehyde diamond. View the board in your TV color.",
			),
		MissingONumber: () => SolverPrompt(h).children("Enter your O number."),
		InvalidONumber: () => SolverPrompt(h).children("O number must be 2, 4, 5, 6, 8, 9, 11, or 15."),
		Solved: ({ steps }) =>
			h.div
				.class(
					cn(
						"grid gap-2 text-center",
						steps.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3",
					),
				)
				.children(
					...Arr.map(steps, (step, index) =>
						h.div
							.class(
								"rounded-lg border border-border/60 bg-background/70 px-2 py-2 dark:bg-background/40",
							)
							.children(
								h.p
									.class("text-xs font-medium text-muted-foreground")
									.children(
										`Step ${index + 1}`,
										h.span.class("sr-only").children(" = "),
										h.span
											.class(
												"mt-0.5 block font-mono text-2xl font-bold text-foreground tabular-nums",
											)
											.children(String(step)),
									),
							),
					),
				),
	})
