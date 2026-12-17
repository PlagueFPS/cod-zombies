import { cn } from "cn"
import { Array as Arr, Data, Match, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { CircleCheck } from "lucide"
import { Icon } from "@/components/icons/icon"
import { FacingButton } from "@/components/solvers/facing-button"
import {
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverPrompt,
	SolverResult,
	SolverResultReset,
	type SolverResultTone,
} from "@/components/solvers/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Tabs } from "@/components/ui/tabs"
import {
	cycleFacing,
	DIRECTION_NAMES,
	DIRECTION_SYMBOLS,
	solveStatueWall,
	STATUE_DIRECTIONS,
	STATUE_LABELS,
	type StatueLabel,
	type StatueTurn,
	TARGET_DIRECTION,
	WALL_IDS,
	WALL_OFFSETS,
} from "@/data/solvers/shadowed-throne-statue"

const WallId = Schema.Literals(WALL_IDS)

const StatueModel = Schema.Struct({
	wallId: WallId,
	/** All four facings are kept, even on the three-statue wall. */
	directions: Schema.Array(Schema.Literals(STATUE_DIRECTIONS)),
	/** The solver stays idle until the player picks a wall or turns a statue. */
	hasInput: Schema.Boolean,
})

type StatueModel = typeof StatueModel.Type

const StatueMessage = UiSchema.TaggedEnum({
	SelectedWall: { wallId: WallId },
	TurnedStatue: { index: Schema.Finite },
	PressedReset: {},
})

type StatueStatus = Data.TaggedEnum<{
	Idle: {}
	Solved: {}
	Solvable: { readonly turns: ReadonlyArray<StatueTurn> }
	Invalid: { readonly statue: StatueLabel }
	Unsolved: {}
}>

const StatueStatus = Data.taggedEnum<StatueStatus>()

/** Every statue facing front, with nothing entered yet. */
const untouched = (wallId: StatueModel["wallId"]): StatueModel => ({
	wallId,
	directions: Arr.map(STATUE_LABELS, () => TARGET_DIRECTION),
	hasInput: false,
})

/** The facings of the statues that stand on the selected wall. */
const visibleStatues = ({ wallId, directions }: StatueModel) =>
	Arr.take(directions, WALL_OFFSETS[wallId].length)

const statusOf = (model: StatueModel): StatueStatus => {
	if (!model.hasInput) return StatueStatus.Idle()

	return Match.value(solveStatueWall(visibleStatues(model), model.wallId)).pipe(
		Match.when({ status: "invalid" }, ({ statue }) => StatueStatus.Invalid({ statue })),
		Match.when({ status: "unsolved" }, () => StatueStatus.Unsolved()),
		Match.when({ status: "solved" }, ({ turns }) =>
			turns.length === 0 ? StatueStatus.Solved() : StatueStatus.Solvable({ turns }),
		),
		Match.exhaustive,
	)
}

const formatTurns = (turns: ReadonlyArray<StatueTurn>) =>
	Arr.join(
		Arr.map(turns, ({ statue, times }) => `${statue} ${times}x`),
		", ",
	)

const statusTones = {
	Idle: "idle",
	Solved: "solved",
	Solvable: "solved",
	Invalid: "warning",
	Unsolved: "warning",
} satisfies Record<StatueStatus["_tag"], SolverResultTone>

/** Lists the turns that point every statue on a Shadowed Throne wall at Barbarossa. */
export const ShadowedThroneStatueSolver = Html.component({
	name: "ShadowedThroneStatueSolver",
	model: StatueModel,
	message: StatueMessage,
	restore: false,
}).make({
	init: () => untouched(1),
	update: {
		SelectedWall: ($, { wallId }) => $.evolve({ wallId, hasInput: true }),
		TurnedStatue: ($, { index }) =>
			$.evolve({
				directions: Arr.map((facing, statue) => (statue === index ? cycleFacing(facing) : facing)),
				hasInput: true,
			}),
		PressedReset: $ => untouched($.model.wallId),
	},
	view: (h, model) => {
		const status = statusOf(model)

		return SolverCard(h, { class: cn("max-w-md") }).children(
			SolverHeader(h, {
				title: "Statue Solver",
				description:
					"Pick the wall, then click each statue until its facing matches the game. Front points at Barbarossa.",
			}),
			CardContent(h, { class: cn("space-y-4 px-5") }).children(
				Tabs(h, {
					label: "Wall",
					value: String(model.wallId),
					tabs: Arr.map(WALL_IDS, id => ({ value: String(id), label: `Wall ${id}` })),
					onSelect: value =>
						Arr.findFirst(WALL_IDS, id => String(id) === value).pipe(
							Option.map(wallId => StatueMessage.SelectedWall({ wallId })),
							Option.getOrUndefined,
						),
					class: cn("w-full"),
					listClass: cn("grid w-full grid-cols-4"),
				}),
				h.div
					.class(cn("grid grid-cols-4 gap-2"))
					.attrs({ role: "group", "aria-label": "Statues" })
					.children(
						...Arr.map(Arr.zip(STATUE_LABELS, visibleStatues(model)), ([label, direction], index) =>
							FacingButton(h, {
								part: "Statue",
								label,
								facing: DIRECTION_NAMES[direction],
								symbol: DIRECTION_SYMBOLS[direction],
								front: direction === TARGET_DIRECTION,
							})
								.key(label)
								.on("click", StatueMessage.TurnedStatue({ index })),
						),
					),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Solution",
					actions: model.hasInput
						? [
								StatueStatus.$is("Solvable")(status) &&
									CopyCodeButton(h, {
										props: { value: formatTurns(status.turns), label: "Copy turn order" },
									}),
								SolverResultReset(h).on("click", StatueMessage.PressedReset()),
							]
						: [],
					content: StatueStatus.$match(status, {
						Idle: () => SolverPrompt(h).children("Set the statues to their in-game facings."),
						Solved: () =>
							h.div
								.class(
									cn("flex items-center justify-center gap-2 text-center text-sm text-foreground"),
								)
								.children(
									Icon(h, CircleCheck, cn("size-4 shrink-0 text-primary")),
									h.span.children("Already solved. Every statue faces the center."),
								),
						Invalid: ({ statue }) =>
							SolverPrompt(h, { class: cn("text-warning-foreground") }).children(
								`Check statue ${statue}. That facing cannot reach the center on this wall.`,
							),
						Unsolved: () =>
							SolverPrompt(h, { class: cn("text-warning-foreground") }).children(
								"These facings do not solve. Check the wall and each statue.",
							),
						Solvable: ({ turns }) =>
							h.ol
								.class(cn("list-none space-y-1.5 pl-0"))
								.children(
									...Arr.map(turns, ({ statue, times }, step) =>
										h.li
											.class(
												cn(
													"flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-sm dark:bg-background/40",
												),
											)
											.children(
												h.span
													.class(cn("flex items-center gap-2 font-medium text-foreground"))
													.children(
														h.span
															.class(
																cn(
																	"flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary tabular-nums",
																),
															)
															.children(String(step + 1)),
														h.span.children(`Turn statue ${statue}`),
													),
												h.span
													.class(
														cn(
															"rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums",
														),
													)
													.children(`${times}×`),
											),
									),
								),
					}),
				}),
			),
		)
	},
})
