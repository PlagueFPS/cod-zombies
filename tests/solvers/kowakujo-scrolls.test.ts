import { Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	formatScrollPresses,
	hasAnyScrollIn,
	initialScrollSolver,
	ScrollSolverMessage,
	scrollSolverStatus,
	ScrollSolverStatus,
	updateScrollSolver,
} from "@/solvers/kowakujo-scrolls"
import { applyScrollPresses, SCROLL_COUNT, solveScrollPuzzle } from "@/utils/scroll-puzzle"

const layoutFromMask = (mask: number) =>
	Arr.makeBy(SCROLL_COUNT, index => ((mask >> index) & 1) === 1)

const everyLayout = Arr.makeBy(1 << SCROLL_COUNT, layoutFromMask)

describe("updateScrollSolver", () => {
	test("sets one scroll, is idempotent, and leaves the rest alone", () => {
		const set = ScrollSolverMessage.ScrollSet({ index: 4, isIn: true })

		for (const layout of everyLayout) {
			const once = updateScrollSolver(layout, set)
			expect(once).toEqual(Arr.map(layout, (isIn, index) => index === 4 || isIn))
			expect(updateScrollSolver(once, set)).toEqual(once)
		}
	})

	test("ignores an unknown scroll and resets to all out", () => {
		const layout = layoutFromMask(37)
		const unknown = ScrollSolverMessage.ScrollSet({ index: SCROLL_COUNT, isIn: true })

		expect(updateScrollSolver(layout, unknown)).toEqual(layout)
		expect(updateScrollSolver(layout, ScrollSolverMessage.Reset())).toBe(initialScrollSolver)
		expect(hasAnyScrollIn(initialScrollSolver)).toBe(false)
	})
})

describe("scrollSolverStatus", () => {
	test("classifies every layout and its presses finish the puzzle", () => {
		const allIn = layoutFromMask((1 << SCROLL_COUNT) - 1)

		for (const layout of everyLayout) {
			const status = scrollSolverStatus(layout)

			ScrollSolverStatus.$match(status, {
				Idle: () => expect(hasAnyScrollIn(layout)).toBe(false),
				Solved: () => expect(layout).toEqual(allIn),
				Unsolvable: () => expect(solveScrollPuzzle(layout)).toBeNull(),
				Solvable: ({ presses }) => {
					expect(presses.length).toBeGreaterThan(0)
					expect(applyScrollPresses(layout, presses)).toEqual(allIn)
				},
			})
		}
	})
})

test("formats presses as scroll positions and skips unknown ones", () => {
	expect(formatScrollPresses([0, 4, 99])).toBe("Top Left, Middle")
})
