import { Array as Arr } from "effect"
import { Html } from "effect/ui/html"
import { CircleCheck } from "lucide"
import { Icon } from "@/components/icon"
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
	formatPillarShots,
	initialPillarSolver,
	pillarShotList,
	PillarSolverMessage,
	PillarSolverModel,
	pillarSolverStatus,
	PillarSolverStatus,
	updatePillarSolver,
} from "@/solvers/frozen-dawn-pillars"
import {
	DIRECTION_NAMES,
	DIRECTION_SYMBOLS,
	PILLAR_IDS,
	PILLAR_LABELS,
} from "@/utils/frozen-dawn-pillar"

const statusTones = {
	Idle: "idle",
	Unsolvable: "warning",
	Solved: "solved",
	Solvable: "solved",
} satisfies Record<PillarSolverStatus["_tag"], SolverResultTone>

/** Counts the shots that turn every block of the Frozen Dawn pillar to the front. */
export const FrozenDawnPillarSolver = Html.component({
	name: "FrozenDawnPillarSolver",
	model: PillarSolverModel,
	message: PillarSolverMessage,
	restore: false,
}).make({
	init: () => initialPillarSolver,
	update: ($, message) => updatePillarSolver($.model, message),
	view: (h, model) => {
		const { directions, hasInput } = model
		const status = pillarSolverStatus(model)

		return SolverCard(h, { class: "max-w-md" }).children(
			SolverHeader(h, {
				title: "Pillar Solver",
				description:
					"Label the blocks A–D from left to right. Click each block to match its in-game facing (down = front, up = back).",
			}),
			CardContent(h, { class: "space-y-4 px-5" }).children(
				h.div
					.class(
						"rounded-lg border border-border/60 bg-muted/35 px-3 py-2 text-center text-xs text-muted-foreground dark:bg-muted/20",
					)
					.children(
						"Shooting a block turns it 180° and touching blocks 90°. Setting a facing here only changes that block.",
					),
				h.div
					.class("grid grid-cols-4 gap-2")
					.attrs({ role: "group", "aria-label": "Pillar blocks" })
					.children(
						...Arr.map(PILLAR_IDS, id =>
							FacingButton(h, {
								part: "Block",
								label: PILLAR_LABELS[id],
								facing: DIRECTION_NAMES[directions[id]],
								symbol: DIRECTION_SYMBOLS[directions[id]],
								front: directions[id] === 0,
							}).on("click", PillarSolverMessage.BlockTurned({ id })),
						),
					),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Solution",
					actions: hasInput
						? [
								PillarSolverStatus.$is("Solvable")(status) &&
									CopyCodeButton(h, {
										props: { value: formatPillarShots(status.shots), label: "Copy shot counts" },
									}),
								SolverResultReset(h).on("click", PillarSolverMessage.Reset()),
							]
						: [],
					content: PillarSolverStatus.$match(status, {
						Idle: () => SolverPrompt(h).children("Set the blocks to their in-game facings."),
						Unsolvable: () =>
							SolverPrompt(h, { class: "text-warning-foreground" }).children(
								"Check each block’s facing.",
							),
						Solved: () =>
							h.div
								.class("flex items-center justify-center gap-2 text-center text-sm text-foreground")
								.children(
									Icon(h, CircleCheck, "size-4 shrink-0 text-primary"),
									h.span.children("Already solved. Every block faces front."),
								),
						Solvable: ({ shots }) =>
							h.ul
								.class("list-none space-y-1.5 pl-0")
								.children(
									...Arr.map(pillarShotList(shots), ({ label, count }) =>
										h.li
											.class(
												"flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-sm dark:bg-background/40",
											)
											.children(
												h.span.class("font-medium text-foreground").children(`Shoot ${label}`),
												h.span
													.class(
														"rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums",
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
