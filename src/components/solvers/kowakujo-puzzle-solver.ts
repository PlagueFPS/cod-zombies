import { cn } from "cn"
import { Array as Arr } from "effect"
import { Html } from "effect/ui/html"
import { CircleCheck } from "lucide"
import { Icon } from "@/components/icon"
import {
	choiceClass,
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverResetButton,
	SolverResult,
	type SolverResultTone,
} from "@/components/solvers/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Toggle } from "@/components/ui/toggle"
import {
	formatScrollPresses,
	hasAnyScrollIn,
	initialScrollSolver,
	ScrollSolverMessage,
	ScrollSolverModel,
	scrollSolverStatus,
	ScrollSolverStatus,
	updateScrollSolver,
} from "@/solvers/kowakujo-scrolls"
import { SCROLL_POSITIONS } from "@/utils/scroll-puzzle"

const statusTones = {
	Idle: "idle",
	Solved: "solved",
	Unsolvable: "warning",
	Solvable: "solved",
} satisfies Record<ScrollSolverStatus["_tag"], SolverResultTone>

/** Finds the fewest presses that push in every scroll of the Kowakujō storage rooms. */
export const KowakujoPuzzleSolver = Html.component({
	name: "KowakujoPuzzleSolver",
	model: ScrollSolverModel,
	message: ScrollSolverMessage,
	restore: false,
}).make({
	init: () => initialScrollSolver,
	update: ($, message) => updateScrollSolver($.model, message),
	view: (h, scrolls) => {
		const status = scrollSolverStatus(scrolls)

		return SolverCard(h, { class: "max-w-2xl" }).children(
			SolverHeader(h, {
				title: "Scroll Puzzle Solver",
				description: "Select which scrolls are pushed in to find the fewest presses needed.",
			}),
			CardContent(h, { class: "px-5" }).children(
				h.div.class("flex flex-col items-stretch gap-5 sm:flex-row").children(
					h.div.class("flex flex-col items-center gap-3").children(
						h.div.class("grid w-full grid-cols-3 gap-2 sm:w-fit").children(
							...Arr.map(Arr.zip(SCROLL_POSITIONS, scrolls), ([position, isIn], index) =>
								Toggle(h, {
									variant: "outline",
									pressed: isIn,
									onToggle: isIn => ScrollSolverMessage.ScrollSet({ index, isIn }),
									class: choiceClass(
										isIn,
										cn(
											"h-16 w-full flex-col gap-1 px-2 py-2 text-center text-xs leading-tight sm:w-[6.75rem]",
											isIn && "text-foreground",
										),
									),
								})
									.attr("aria-label", `${position} scroll ${isIn ? "in" : "out"}`)
									.children(
										h.span
											.class(
												cn(
													"inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase",
													isIn ? "text-primary" : "text-muted-foreground",
												),
											)
											.children(
												h.span.class(
													cn(
														"size-1.5 rounded-full transition-colors duration-150",
														isIn ? "bg-primary" : "bg-muted-foreground/40",
													),
												),
												isIn ? "In" : "Out",
											),
										h.span
											.class("text-xs font-medium whitespace-nowrap text-foreground/90")
											.children(position),
									),
							),
						),
						SolverResetButton(h)
							.on("click", ScrollSolverMessage.Reset())
							.disabled(!hasAnyScrollIn(scrolls)),
					),
					SolverResult(h, {
						tone: statusTones[status._tag],
						label: "Solution",
						actions: ScrollSolverStatus.$is("Solvable")(status)
							? [
									CopyCodeButton(h, {
										props: {
											value: formatScrollPresses(status.presses),
											label: "Copy scroll order",
										},
									}),
								]
							: [],
						class: "flex flex-1 flex-col justify-between sm:min-w-[13rem]",
						content: ScrollSolverStatus.$match(status, {
							Idle: () =>
								h.div
									.class("my-auto py-3 text-center text-sm text-muted-foreground")
									.children("Toggle the scrolls currently pushed in."),
							Solved: () =>
								h.div
									.class(
										"my-auto flex flex-col items-center gap-1.5 py-2 text-center text-sm text-foreground",
									)
									.children(
										Icon(h, CircleCheck, "size-5 text-primary"),
										h.span.children("All scrolls are already pushed in. No presses needed."),
									),
							Unsolvable: () =>
								h.div
									.class("my-auto py-2 text-center text-sm text-warning-foreground")
									.children(
										"This layout cannot be solved. Double-check which scrolls are pushed in.",
									),
							Solvable: ({ presses }) =>
								h.ol
									.class("my-auto list-none space-y-1.5 pl-0")
									.children(
										...Arr.map(presses, (scroll, step) =>
											h.li
												.class(
													"flex items-center gap-2.5 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-sm font-medium text-foreground dark:bg-background/40",
												)
												.children(
													h.span
														.class(
															"flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary tabular-nums",
														)
														.children(String(step + 1)),
													h.span.children(SCROLL_POSITIONS[scroll]),
												),
										),
									),
						}),
					}),
				),
			),
		)
	},
})
