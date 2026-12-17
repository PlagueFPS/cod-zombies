import { cn } from "cn"
import { Array as Arr, Data, Exit, Record as Rec, Schema, String as Str } from "effect"
import { UiSchema } from "effect/ui"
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

const isValidInt = Schema.isBetween({ minimum: 0, maximum: 99 })

const TerminusCodeSchema = Schema.Struct({
	x: Schema.FiniteFromString.pipe(Schema.check(Schema.isInt(), isValidInt)),
	y: Schema.FiniteFromString.pipe(Schema.check(Schema.isInt(), isValidInt)),
	z: Schema.FiniteFromString.pipe(Schema.check(Schema.isInt(), isValidInt)),
})

const decodeTerminusCode = Schema.decodeUnknownExit(TerminusCodeSchema)

const FIELDS = ["x", "y", "z"] as const

/** What each input holds, as typed. */
const TerminusModel = Schema.Struct({ x: Schema.String, y: Schema.String, z: Schema.String })

type TerminusModel = typeof TerminusModel.Type

const TerminusMessage = UiSchema.TaggedEnum({
	ChangedValue: { field: Schema.Literals(FIELDS), value: Schema.String },
	PressedReset: {},
})

interface TerminusAnswer {
	readonly formula: string
	readonly value: number
}

type TerminusStatus = Data.TaggedEnum<{
	Incomplete: {}
	Invalid: {}
	Solved: { readonly answers: ReadonlyArray<TerminusAnswer> }
}>

const TerminusStatus = Data.taggedEnum<TerminusStatus>()

const EMPTY: TerminusModel = { x: "", y: "", z: "" }

const isEmpty = (value: string) => value === ""

const statusOf = (model: TerminusModel): TerminusStatus => {
	if (Arr.some(Rec.values(model), isEmpty)) return TerminusStatus.Incomplete()

	return Exit.match(decodeTerminusCode(model), {
		onFailure: (): TerminusStatus => TerminusStatus.Invalid(),
		onSuccess: ({ x, y, z }) =>
			TerminusStatus.Solved({
				answers: [
					{ formula: "2X + 11", value: 2 * x + 11 },
					{ formula: "2Z + Y - 5", value: 2 * z + y - 5 },
					{ formula: "|Y + Z - X|", value: Math.abs(y + z - x) },
				],
			}),
	})
}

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
	init: () => EMPTY,
	update: {
		ChangedValue: ($, { field, value }) => ({ ...$.model, [field]: value }),
		PressedReset: () => EMPTY,
	},
	view: (h, values) => {
		const status = statusOf(values)

		return SolverCard(h, { class: cn("max-w-md") }).children(
			SolverHeader(h, {
				title: "Terminus Terminal Code",
				description: "Enter the X, Y, and Z values from the sticky notes and chalkboard.",
			}),
			CardContent(h, { class: cn("space-y-4 px-5") }).children(
				h.div.class(cn("grid grid-cols-3 gap-3")).children(
					...Arr.map(FIELDS, field =>
						SolverNumberField(h, {
							id: field,
							name: field,
							title: field,
							label: Str.toUpperCase(field),
							value: values[field],
							onUpdate: value => TerminusMessage.ChangedValue({ field, value }),
							placeholder: "00",
							max: 99,
						}),
					),
				),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Your Code",
					actions: !Arr.every(Rec.values(values), isEmpty)
						? [
								TerminusStatus.$is("Solved")(status) &&
									CopyCodeButton(h, {
										props: {
											value: Arr.join(
												Arr.map(status.answers, ({ value }) => String(value)),
												", ",
											),
										},
									}),
								SolverResultReset(h).on("click", TerminusMessage.PressedReset()),
							]
						: [],
					content: TerminusStatus.$match(status, {
						Incomplete: () => SolverPrompt(h).children("Enter your X, Y, and Z values above."),
						Invalid: () =>
							SolverPrompt(h, { class: cn("text-destructive") }).children(
								"Enter positive 1 or 2 digit whole numbers (0–99).",
							),
						Solved: ({ answers }) =>
							h.div
								.class(cn("grid grid-cols-3 gap-2"))
								.children(
									...Arr.map(answers, ({ formula, value }) =>
										h.div
											.class(
												cn(
													"flex flex-col items-center rounded-lg border border-border/60 bg-background/70 px-2 py-2 dark:bg-background/40",
												),
											)
											.children(
												h.span
													.class(cn("font-mono text-[10px] text-muted-foreground"))
													.children(formula),
												h.span
													.class(cn("font-mono text-2xl font-bold text-foreground tabular-nums"))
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
