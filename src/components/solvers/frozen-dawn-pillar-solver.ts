import { cn } from "cn"
import { Array as Arr, Data, Option, Schema } from "effect"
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
import {
	DIRECTION_NAMES,
	DIRECTION_SYMBOLS,
	PILLAR_IDS,
	PILLAR_LABELS,
	type PillarState,
	rotatePillar,
	solvePillars,
} from "@/data/solvers/frozen-dawn-pillar"

const BlockId = Schema.Literals(PILLAR_IDS)

const Facing = Schema.Literals([0, 1, 2, 3])

const PillarModel = Schema.Struct({
	directions: Schema.Tuple([Facing, Facing, Facing, Facing]),
	/** The solver stays idle until the player changes a block. */
	hasInput: Schema.Boolean,
})

type PillarModel = typeof PillarModel.Type

const PillarMessage = UiSchema.TaggedEnum({
	TurnedBlock: { id: BlockId },
	PressedReset: {},
})

type PillarStatus = Data.TaggedEnum<{
	Idle: {}
	Unsolvable: {}
	Solved: {}
	Solvable: { readonly shots: PillarState }
}>

const PillarStatus = Data.taggedEnum<PillarStatus>()

const UNTOUCHED: PillarModel = { directions: [0, 0, 0, 0], hasInput: false }

const statusOf = ({ directions, hasInput }: PillarModel): PillarStatus => {
	if (!hasInput) return PillarStatus.Idle()

	return Option.match(solvePillars(directions), {
		onNone: (): PillarStatus => PillarStatus.Unsolvable(),
		onSome: shots =>
			Arr.every(shots, count => count === 0)
				? PillarStatus.Solved()
				: PillarStatus.Solvable({ shots }),
	})
}

/** The blocks that need shooting, from left to right. */
const blocksToShoot = (shots: PillarState) =>
	Arr.flatMap(PILLAR_IDS, id =>
		shots[id] > 0 ? [{ label: PILLAR_LABELS[id], count: shots[id] }] : [],
	)

const formatShots = (shots: PillarState) =>
	Arr.join(
		Arr.map(blocksToShoot(shots), ({ label, count }) => `${label} ${count}x`),
		", ",
	)

const statusTones = {
	Idle: "idle",
	Unsolvable: "warning",
	Solved: "solved",
	Solvable: "solved",
} satisfies Record<PillarStatus["_tag"], SolverResultTone>

/** Counts the shots that turn every block of the Frozen Dawn pillar to the front. */
export const FrozenDawnPillarSolver = Html.component({
	name: "FrozenDawnPillarSolver",
	model: PillarModel,
	message: PillarMessage,
	restore: false,
}).make({
	init: () => UNTOUCHED,
	update: {
		TurnedBlock: ($, { id }) => {
			const [a, b, c, d] = $.model.directions

			const turned = (block: typeof BlockId.Type, facing: typeof Facing.Type) =>
				block === id ? rotatePillar(facing + 1) : facing

			return {
				directions: [turned(0, a), turned(1, b), turned(2, c), turned(3, d)],
				hasInput: true,
			}
		},
		PressedReset: () => UNTOUCHED,
	},
	view: (h, model) => {
		const { directions, hasInput } = model
		const status = statusOf(model)

		return SolverCard(h, { class: cn("max-w-md") }).children(
			SolverHeader(h, {
				title: "Pillar Solver",
				description:
					"Label the blocks A–D from left to right. Click each block to match its in-game facing (down = front, up = back).",
			}),
			CardContent(h, { class: cn("space-y-4 px-5") }).children(
				h.div
					.class(
						cn(
							"rounded-lg border border-border/60 bg-muted/35 px-3 py-2 text-center text-xs text-muted-foreground dark:bg-muted/20",
						),
					)
					.children(
						"Shooting a block turns it 180° and touching blocks 90°. Setting a facing here only changes that block.",
					),
				h.div
					.class(cn("grid grid-cols-4 gap-2"))
					.attrs({ role: "group", "aria-label": "Pillar blocks" })
					.children(
						...Arr.map(PILLAR_IDS, id =>
							FacingButton(h, {
								part: "Block",
								label: PILLAR_LABELS[id],
								facing: DIRECTION_NAMES[directions[id]],
								symbol: DIRECTION_SYMBOLS[directions[id]],
								front: directions[id] === 0,
							}).on("click", PillarMessage.TurnedBlock({ id })),
						),
					),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Solution",
					actions: hasInput
						? [
								PillarStatus.$is("Solvable")(status) &&
									CopyCodeButton(h, {
										props: { value: formatShots(status.shots), label: "Copy shot counts" },
									}),
								SolverResultReset(h).on("click", PillarMessage.PressedReset()),
							]
						: [],
					content: PillarStatus.$match(status, {
						Idle: () => SolverPrompt(h).children("Set the blocks to their in-game facings."),
						Unsolvable: () =>
							SolverPrompt(h, { class: cn("text-warning-foreground") }).children(
								"Check each block’s facing.",
							),
						Solved: () =>
							h.div
								.class(
									cn("flex items-center justify-center gap-2 text-center text-sm text-foreground"),
								)
								.children(
									Icon(h, CircleCheck, cn("size-4 shrink-0 text-primary")),
									h.span.children("Already solved. Every block faces front."),
								),
						Solvable: ({ shots }) =>
							h.ul
								.class(cn("list-none space-y-1.5 pl-0"))
								.children(
									...Arr.map(blocksToShoot(shots), ({ label, count }) =>
										h.li
											.class(
												cn(
													"flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-sm dark:bg-background/40",
												),
											)
											.children(
												h.span.class(cn("font-medium text-foreground")).children(`Shoot ${label}`),
												h.span
													.class(
														cn(
															"rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums",
														),
													)
													.children(`${count}×`),
											),
									),
								),
					}),
				}),
			),
		)
	},
})
