import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Data, Option, Schema, Stream } from "effect"
import { Command, Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import {
	aotrtONumberChanges,
	readAotrtONumber,
	SaveAotrtONumber,
} from "@/components/solvers/aotrt-o-number-storage"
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
import { decodeAotrtONumberString, O_NUMBERS } from "@/data/solvers/aotrt-o-number"
import { slugify } from "@/utils/format"

const SavedONumber = Schema.Option(Schema.Literals(O_NUMBERS))

/** What each input holds, as typed, and the O number saved for the session. */
const ChemicalModel = Schema.Struct({
	top: Schema.String,
	left: Schema.String,
	oNumber: Schema.String,
	savedONumber: SavedONumber,
})

type ChemicalModel = typeof ChemicalModel.Type

const ChemicalMessage = UiSchema.TaggedEnum({
	ChangedValue: { field: Schema.Literals(["top", "left", "oNumber"]), value: Schema.String },
	PressedReset: {},
	ReadSavedONumber: { savedONumber: SavedONumber },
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
	{ top, left, oNumber: typed, savedONumber }: ChemicalModel,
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
export const AotrtChemicalTool = Html.component({
	name: "AotrtChemicalTool",
	props: Schema.Struct({ chemical: AotrtChemical }),
	model: ChemicalModel,
	message: ChemicalMessage,
	restore: false,
}).make({
	init: () => ({ ...EMPTY, savedONumber: readAotrtONumber() }),
	update: {
		ChangedValue: ($, { field, value }) => {
			const next = $.set({ ...$.model, [field]: value })
			const typed = field === "oNumber" ? decodeAotrtONumberString(value) : Option.none()

			return Option.isSome(typed) && Option.isNone($.model.savedONumber)
				? next.run(SaveAotrtONumber.make({ oNumber: typed.value }).pipe(Command.asNoop))
				: next
		},
		PressedReset: $ => $.evolve(EMPTY),
		ReadSavedONumber: ($, { savedONumber }) => $.evolve({ savedONumber }),
	},
	subscriptions: () => [
		Subscription.make(
			"savedONumber",
			aotrtONumberChanges.pipe(
				Stream.map(savedONumber => ChemicalMessage.ReadSavedONumber({ savedONumber })),
			),
		),
	],
	view: (h, model) => {
		const { chemical } = h.props
		const status = statusOf(chemical, model)
		const idPrefix = `aotrt-${slugify(chemical)}`
		const asksONumber = Option.isNone(model.savedONumber)

		return SolverCard(h, { class: cn("max-w-md") }).children(
			SolverHeader(h, { title: "Chemical station numbers", badge: chemical }),
			CardContent(h, { class: cn("space-y-4 px-5") }).children(
				h.div.class(cn(asksONumber ? "grid grid-cols-3 gap-3" : "grid grid-cols-2 gap-3")).children(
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
			SolverPrompt(h, { class: cn("text-warning-foreground") }).children(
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
								cn(
									"rounded-lg border border-border/60 bg-background/70 px-2 py-2 dark:bg-background/40",
								),
							)
							.children(
								h.p
									.class(cn("text-xs font-medium text-muted-foreground"))
									.children(
										`Step ${index + 1}`,
										h.span.class(cn("sr-only")).children(" = "),
										h.span
											.class(
												cn(
													"mt-0.5 block font-mono text-2xl font-bold text-foreground tabular-nums",
												),
											)
											.children(String(step)),
									),
							),
					),
				),
	})
