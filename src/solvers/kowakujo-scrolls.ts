import { Array as Arr, Data, Predicate, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { SCROLL_COUNT, SCROLL_POSITIONS, solveScrollPuzzle } from "@/utils/scroll-puzzle"

/** Whether each scroll is pushed in, in `SCROLL_POSITIONS` order. */
export const ScrollSolverModel = Schema.Array(Schema.Boolean)

export type ScrollSolverModel = typeof ScrollSolverModel.Type

export const initialScrollSolver: ScrollSolverModel = Arr.makeBy(SCROLL_COUNT, () => false)

export const ScrollSolverMessage = UiSchema.TaggedEnum({
	ScrollSet: { index: Schema.Finite, isIn: Schema.Boolean },
	Reset: {},
})

export type ScrollSolverMessage = typeof ScrollSolverMessage.Type

export const updateScrollSolver = (
	model: ScrollSolverModel,
	message: ScrollSolverMessage,
): ScrollSolverModel =>
	ScrollSolverMessage.match(message, {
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
