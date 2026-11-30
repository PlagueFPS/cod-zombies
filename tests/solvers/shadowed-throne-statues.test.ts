import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Option, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	canResetStatues,
	formatStatueTurns,
	initialStatueSolver,
	StatueSolverMessage,
	statueSolverStatus,
	StatueSolverStatus,
	updateStatueSolver,
	visibleStatues,
} from "@/solvers/shadowed-throne-statues"
import { WALL_IDS, WALL_OFFSETS } from "@/utils/shadowed-throne-statue"

/** 1–4 pick a wall and 5–8 turn a statue. */
const messageArb = Arbitrary.schema(
	Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 8 })),
).pipe(
	Arbitrary.map(move =>
		Arr.findFirst(WALL_IDS, id => id === move).pipe(
			Option.match({
				onNone: () => StatueSolverMessage.StatueTurned({ index: move - 5 }),
				onSome: wallId => StatueSolverMessage.WallSelected({ wallId }),
			}),
		),
	),
)

const messagesArb = Arbitrary.array(messageArb, { maxLength: 20 })

const play = (messages: readonly StatueSolverMessage[]) =>
	Arr.reduce(messages, initialStatueSolver, updateStatueSolver)

describe("updateStatueSolver", () => {
	test("turns one statue a quarter and keeps the wall", () => {
		expect(
			updateStatueSolver(initialStatueSolver, StatueSolverMessage.StatueTurned({ index: 1 })),
		).toEqual({ wallId: 1, directions: [2, 3, 2, 2], hasInput: true })
	})

	test("keeps the fourth facing while the three-statue wall hides it", () => {
		const model = play([
			StatueSolverMessage.WallSelected({ wallId: 2 }),
			StatueSolverMessage.StatueTurned({ index: 3 }),
			StatueSolverMessage.WallSelected({ wallId: 1 }),
		])

		expect(visibleStatues(model)).toEqual([2, 2, 2])
		expect(
			visibleStatues(updateStatueSolver(model, StatueSolverMessage.WallSelected({ wallId: 3 }))),
		).toEqual([2, 2, 2, 3])
	})

	it.prop("shows the wall's statues and resets everything but the wall", [messagesArb], ([all]) => {
		const model = play(all)
		const reset = updateStatueSolver(model, StatueSolverMessage.Reset())

		expect(visibleStatues(model)).toHaveLength(WALL_OFFSETS[model.wallId].length)
		expect(reset).toEqual({ ...initialStatueSolver, wallId: model.wallId })
		expect(canResetStatues(reset)).toBe(false)
		expect(canResetStatues(model)).toBe(all.length > 0)
	})
})

describe("statueSolverStatus", () => {
	it.prop("is idle only without input", [messagesArb], ([all]) => {
		expect(StatueSolverStatus.$is("Idle")(statueSolverStatus(play(all)))).toBe(all.length === 0)
	})

	test("separates solved, already solved, and invalid walls", () => {
		const turnA = StatueSolverMessage.StatueTurned({ index: 0 })

		expect(statueSolverStatus(play([StatueSolverMessage.WallSelected({ wallId: 2 })]))).toEqual(
			StatueSolverStatus.AlreadySolved(),
		)
		expect(StatueSolverStatus.$is("Solved")(statueSolverStatus(play([turnA])))).toBe(true)
		expect(
			statueSolverStatus(play([turnA, StatueSolverMessage.WallSelected({ wallId: 3 })])),
		).toEqual(StatueSolverStatus.Invalid({ statue: "A" }))
	})
})

test("formats turns in order", () => {
	expect(
		formatStatueTurns([
			{ statue: "A", times: 2 },
			{ statue: "C", times: 1 },
		]),
	).toBe("A 2x, C 1x")
})
