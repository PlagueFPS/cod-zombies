import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { DISK_SELECTION_SIZE, TBFB_DISK_PATHS } from "@/data/tbfb-disk-paths"
import { TBFB_DISK_SYMBOLS } from "@/data/tbfb-disk-puzzle"
import {
	diskInsertionOrders,
	DiskSolverMessage,
	initialDiskSolver,
	isDiskLocked,
	isDiskSelectionFull,
	updateDiskSolver,
} from "@/solvers/tbfb-disks"

const symbolIds = Arr.map(TBFB_DISK_SYMBOLS, symbol => symbol.id)

type SymbolId = (typeof symbolIds)[number]

const play = (ids: readonly SymbolId[]) =>
	Arr.reduce(ids, initialDiskSolver, (model, symbolId) =>
		updateDiskSolver(model, DiskSolverMessage.SymbolToggled({ symbolId })),
	)

const picksArb = Arbitrary.array(Arbitrary.schema(Schema.Literals(symbolIds)), { maxLength: 16 })

describe("updateDiskSolver", () => {
	it.prop("never holds duplicates or more than four symbols", [picksArb], ([picks]) => {
		const selected = play(picks)

		expect(new Set(selected).size).toBe(selected.length)
		expect(selected.length).toBeLessThanOrEqual(DISK_SELECTION_SIZE)
		expect(isDiskSelectionFull(selected)).toBe(selected.length === DISK_SELECTION_SIZE)
	})

	it.prop("ignores locked symbols and toggles the others", [picksArb], ([picks]) => {
		const selected = play(picks)

		for (const symbolId of symbolIds) {
			const next = updateDiskSolver(selected, DiskSolverMessage.SymbolToggled({ symbolId }))

			if (isDiskLocked(selected, symbolId)) expect(next).toBe(selected)
			else expect(next.includes(symbolId)).toBe(!selected.includes(symbolId))
		}
	})

	test("resets to nothing selected", () => {
		expect(updateDiskSolver(["x", "n"], DiskSolverMessage.Reset())).toBe(initialDiskSolver)
	})
})

describe("diskInsertionOrders", () => {
	test("lists an order once when two paths agree", () => {
		expect(diskInsertionOrders(["wings-diamond", "x", "four-triangles", "n"])).toEqual([
			["n", "four-triangles", "x", "wings-diamond"],
		])
	})

	test("keeps distinct orders in path order", () => {
		expect(diskInsertionOrders(["n", "eagle", "lambda", "plus"])).toEqual([
			["eagle", "lambda", "plus", "n"],
			["lambda", "plus", "eagle", "n"],
		])
	})

	test("is empty until four symbols on one path are selected", () => {
		expect(diskInsertionOrders(["x", "n", "plus"])).toEqual([])
		expect(diskInsertionOrders(["x", "n", "plus", "eagle"])).toEqual([])
	})
})

test("every symbol on a path has an icon", () => {
	for (const path of TBFB_DISK_PATHS) {
		expect(symbolIds).toEqual(expect.arrayContaining([...path.symbols]))
	}
})
