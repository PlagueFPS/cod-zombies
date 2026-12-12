import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Option, Schema, Stream } from "effect"
import { Command, Subscription, UiSchema } from "effect/ui"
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
	AotrtChemicalMessage,
	AotrtChemicalModel,
	aotrtChemicalStatus,
	AotrtChemicalStatus,
	hasAnyAotrtChemicalValue,
	initialAotrtChemical,
	typedONumber,
	updateAotrtChemical,
} from "@/solvers/aotrt-chemical"
import { AotrtChemical } from "@/utils/aotrt-chemical"
import { O_NUMBERS } from "@/utils/aotrt-o-number"
import {
	aotrtONumberChanges,
	readAotrtONumber,
	SaveAotrtONumber,
} from "@/utils/aotrt-o-number-storage"
import { slugify } from "@/utils/shared-functions"

const SavedONumber = Schema.Option(Schema.Literals(O_NUMBERS))

const ChemicalToolMessage = UiSchema.TaggedEnum({
	EditedValues: { edit: AotrtChemicalMessage },
	ReadSavedONumber: { savedONumber: SavedONumber },
})

const statusTones = {
	NeedsDiamond: "idle",
	InvalidDiamond: "warning",
	WrongTvColor: "warning",
	MissingONumber: "idle",
	InvalidONumber: "idle",
	Solved: "solved",
} satisfies Record<AotrtChemicalStatus["_tag"], SolverResultTone>

/**
 * The steps at one chemical station of Attack of the Radioactive Thing. It asks for the O number
 * only until one is saved, here or in the number tool.
 */
export const AotrtChemicalTool = Html.component({
	name: "AotrtChemicalTool",
	props: Schema.Struct({ chemical: AotrtChemical }),
	model: Schema.Struct({ values: AotrtChemicalModel, savedONumber: SavedONumber }),
	message: ChemicalToolMessage,
	restore: false,
}).make({
	init: () => ({ values: initialAotrtChemical, savedONumber: readAotrtONumber() }),
	update: {
		EditedValues: ($, { edit }) => {
			const values = updateAotrtChemical($.model.values, edit)
			const typed = typedONumber(values)
			const next = $.evolve({ values })

			return Option.isSome(typed) && Option.isNone($.model.savedONumber)
				? next.run(SaveAotrtONumber.make({ oNumber: typed.value }).pipe(Command.asNoop))
				: next
		},
		ReadSavedONumber: ($, { savedONumber }) => $.evolve({ savedONumber }),
	},
	subscriptions: () => [
		Subscription.make(
			"savedONumber",
			aotrtONumberChanges.pipe(
				Stream.map(savedONumber => ChemicalToolMessage.ReadSavedONumber({ savedONumber })),
			),
		),
	],
	view: (h, { values, savedONumber }) => {
		const { chemical } = h.props
		const status = aotrtChemicalStatus(chemical, values, savedONumber)
		const idPrefix = `aotrt-${slugify(chemical)}`
		const asksONumber = Option.isNone(savedONumber)
		const edited = (edit: AotrtChemicalMessage) => ChemicalToolMessage.EditedValues({ edit })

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
							value: values.oNumber,
							onUpdate: value => edited(AotrtChemicalMessage.ONumberChanged({ value })),
							placeholder: "4",
							min: 1,
						}).key("oNumber"),
					SolverNumberField(h, {
						id: `${idPrefix}-top`,
						name: "top",
						title: "Top",
						label: "Top",
						value: values.top,
						onUpdate: value => edited(AotrtChemicalMessage.TopChanged({ value })),
						placeholder: "8",
						min: 1,
					}).key("top"),
					SolverNumberField(h, {
						id: `${idPrefix}-left`,
						name: "left",
						title: "Left",
						label: "Left",
						value: values.left,
						onUpdate: value => edited(AotrtChemicalMessage.LeftChanged({ value })),
						placeholder: "1",
						min: 1,
					}).key("left"),
				),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Steps",
					actions: hasAnyAotrtChemicalValue(values)
						? [
								AotrtChemicalStatus.$is("Solved")(status) &&
									CopyCodeButton(h, {
										props: {
											value: Arr.join(Arr.map(status.steps, String), ", "),
											label: "Copy chemical steps",
										},
									}),
								SolverResultReset(h).on("click", edited(AotrtChemicalMessage.Reset())),
							]
						: [],
					content: statusContent(h, status),
				}),
			),
		)
	},
})

const statusContent = <M>(h: HtmlTypes.H<M>, status: AotrtChemicalStatus) =>
	AotrtChemicalStatus.$match(status, {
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
