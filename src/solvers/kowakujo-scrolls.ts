import { Array as Arr, Data, Predicate } from "effect"
import { SCROLL_COUNT, SCROLL_POSITIONS, solveScrollPuzzle } from "@/utils/scroll-puzzle"

/** Whether each scroll is pushed in, in `SCROLL_POSITIONS` order. */
export type ScrollSolverModel = readonly boolean[]

export const initialScrollSolver: ScrollSolverModel = Arr.makeBy(SCROLL_COUNT, () => false)

export type ScrollSolverMessage = Data.TaggedEnum<{
	ScrollSet: { readonly index: number; readonly isIn: boolean }
	Reset: {}
}>

export const ScrollSolverMessage = Data.taggedEnum<ScrollSolverMessage>()

export const updateScrollSolver = (
	model: ScrollSolverModel,
	message: ScrollSolverMessage,
): ScrollSolverModel =>
	ScrollSolverMessage.$match(message, {
		ScrollSet: ({ index, isIn }): ScrollSolverModel =>
			Arr.map(model, (current, scrollIndex) => (scrollIndex === index ? isIn : current)),
		Reset: () => initialScrollSolver,
	})

export type ScrollSolverStatus = Data.TaggedEnum<{
	Idle: {}
	Solved: {}
	Unsolvable: {}
	Solvable: { readonly presses: readonly number[] }
}>

export const ScrollSolverStatus = Data.taggedEnum<ScrollSolverStatus>()

export const hasAnyScrollIn = (model: ScrollSolverModel) => Arr.some(model, Boolean)

export function scrollSolverStatus(model: ScrollSolverModel): ScrollSolverStatus {
	if (!hasAnyScrollIn(model)) return ScrollSolverStatus.Idle()

	if (Arr.every(model, Boolean)) return ScrollSolverStatus.Solved()

	const presses = solveScrollPuzzle(model)

	return Predicate.isNull(presses)
		? ScrollSolverStatus.Unsolvable()
		: ScrollSolverStatus.Solvable({ presses })
}

export const formatScrollPresses = (presses: readonly number[]) =>
	Arr.join(
		Arr.flatMap(presses, index => {
			const position = SCROLL_POSITIONS[index]

			return Predicate.isNotUndefined(position) ? [position] : []
		}),
		", ",
	)
