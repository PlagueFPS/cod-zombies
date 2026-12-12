import { Array as Arr, Option } from "effect"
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
import { Tabs } from "@/components/ui/tabs"
import {
	canResetStatues,
	formatStatueTurns,
	initialStatueSolver,
	StatueSolverMessage,
	StatueSolverModel,
	statueSolverStatus,
	StatueSolverStatus,
	updateStatueSolver,
	visibleStatues,
} from "@/solvers/shadowed-throne-statues"
import {
	DIRECTION_NAMES,
	DIRECTION_SYMBOLS,
	STATUE_LABELS,
	TARGET_DIRECTION,
	WALL_IDS,
} from "@/utils/shadowed-throne-statue"

const statusTones = {
	Idle: "idle",
	Solved: "solved",
	Solvable: "solved",
	Invalid: "warning",
	Unsolved: "warning",
} satisfies Record<StatueSolverStatus["_tag"], SolverResultTone>

/** Lists the turns that point every statue on a Shadowed Throne wall at Barbarossa. */
export const ShadowedThroneStatueSolver = Html.component({
	name: "ShadowedThroneStatueSolver",
	model: StatueSolverModel,
	message: StatueSolverMessage,
	restore: false,
}).make({
	init: () => initialStatueSolver,
	update: ($, message) => updateStatueSolver($.model, message),
	view: (h, model) => {
		const status = statueSolverStatus(model)

		return SolverCard(h, { class: "max-w-md" }).children(
			SolverHeader(h, {
				title: "Statue Solver",
				description:
					"Pick the wall, then click each statue until its facing matches the game. Front points at Barbarossa.",
			}),
			CardContent(h, { class: "space-y-4 px-5" }).children(
				Tabs(h, {
					label: "Wall",
					value: String(model.wallId),
					tabs: Arr.map(WALL_IDS, id => ({ value: String(id), label: `Wall ${id}` })),
					onSelect: value =>
						Arr.findFirst(WALL_IDS, id => String(id) === value).pipe(
							Option.map(wallId => StatueSolverMessage.WallSelected({ wallId })),
							Option.getOrUndefined,
						),
					class: "w-full",
					listClass: "grid w-full grid-cols-4",
				}),
				h.div
					.class("grid grid-cols-4 gap-2")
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
								.on("click", StatueSolverMessage.StatueTurned({ index })),
						),
					),
				SolverResult(h, {
					tone: statusTones[status._tag],
					label: "Solution",
					actions: canResetStatues(model)
						? [
								StatueSolverStatus.$is("Solvable")(status) &&
									CopyCodeButton(h, {
										props: { value: formatStatueTurns(status.turns), label: "Copy turn order" },
									}),
								SolverResultReset(h).on("click", StatueSolverMessage.Reset()),
							]
						: [],
					content: StatueSolverStatus.$match(status, {
						Idle: () => SolverPrompt(h).children("Set the statues to their in-game facings."),
						Solved: () =>
							h.div
								.class("flex items-center justify-center gap-2 text-center text-sm text-foreground")
								.children(
									Icon(h, CircleCheck, "size-4 shrink-0 text-primary"),
									h.span.children("Already solved. Every statue faces the center."),
								),
						Invalid: ({ statue }) =>
							SolverPrompt(h, { class: "text-warning-foreground" }).children(
								`Check statue ${statue}. That facing cannot reach the center on this wall.`,
							),
						Unsolved: () =>
							SolverPrompt(h, { class: "text-warning-foreground" }).children(
								"These facings do not solve. Check the wall and each statue.",
							),
						Solvable: ({ turns }) =>
							h.ol
								.class("list-none space-y-1.5 pl-0")
								.children(
									...Arr.map(turns, ({ statue, times }, step) =>
										h.li
											.class(
												"flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-sm dark:bg-background/40",
											)
											.children(
												h.span
													.class("flex items-center gap-2 font-medium text-foreground")
													.children(
														h.span
															.class(
																"flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary tabular-nums",
															)
															.children(String(step + 1)),
														h.span.children(`Turn statue ${statue}`),
													),
												h.span
													.class(
														"rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums",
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
