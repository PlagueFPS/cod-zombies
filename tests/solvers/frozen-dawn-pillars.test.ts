import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	formatPillarShots,
	initialPillarSolver,
	pillarShotList,
	PillarSolverMessage,
	pillarSolverStatus,
	PillarSolverStatus,
	updatePillarSolver,
	type PillarId,
} from "@/solvers/frozen-dawn-pillars"
import { solvePillars } from "@/utils/frozen-dawn-pillar"

const turn = (id: PillarId) => PillarSolverMessage.BlockTurned({ id })

const turnsArb = Arbitrary.array(Arbitrary.schema(Schema.Literals([0, 1, 2, 3])), { maxLength: 20 })

const play = (ids: readonly PillarId[]) =>
	Arr.reduce(ids, initialPillarSolver, (model, id) => updatePillarSolver(model, turn(id)))

describe("updatePillarSolver", () => {
	test("turns only the chosen block and records input", () => {
		expect(updatePillarSolver(initialPillarSolver, turn(2))).toEqual({
			directions: [0, 0, 1, 0],
			hasInput: true,
		})
	})

	it.prop("counts quarter turns per block in any order", [turnsArb], ([ids]) => {
		const turnsOf = (block: PillarId) => Arr.filter(ids, id => id === block).length % 4

		expect(play(ids).directions).toEqual([turnsOf(0), turnsOf(1), turnsOf(2), turnsOf(3)])
	})

	it.prop("resets to the initial model", [turnsArb], ([ids]) => {
		expect(updatePillarSolver(play(ids), PillarSolverMessage.Reset())).toBe(initialPillarSolver)
	})
})

describe("pillarSolverStatus", () => {
	test("separates no input from an already solved layout", () => {
		expect(pillarSolverStatus(initialPillarSolver)).toEqual(PillarSolverStatus.Idle())
		expect(pillarSolverStatus(play([1, 1, 1, 1]))).toEqual(PillarSolverStatus.AlreadySolved())
	})

	it.prop("agrees with the solver once there is input", [turnsArb], ([ids]) => {
		const model = play(ids)
		const status = pillarSolverStatus(model)

		if (!PillarSolverStatus.$is("Solved")(status)) return

		expect(status.shots).toEqual(solvePillars(model.directions).valueOrUndefined)
		expect(Arr.some(status.shots, count => count > 0)).toBe(true)
	})
})

test("lists and formats only blocks that need shots", () => {
	expect(pillarShotList([0, 2, 0, 1])).toEqual([
		{ id: 1, label: "B", count: 2 },
		{ id: 3, label: "D", count: 1 },
	])
	expect(formatPillarShots([0, 2, 0, 1])).toBe("B 2x, D 1x")
})
