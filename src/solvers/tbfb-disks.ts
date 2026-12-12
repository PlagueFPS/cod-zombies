import { Array as Arr, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { DISK_SELECTION_SIZE, solveTbfbDiskPuzzle, TbfbDiskSymbolId } from "@/data/tbfb-disk-paths"

/** Selected symbols in the order they were picked. */
export const DiskSolverModel = Schema.Array(TbfbDiskSymbolId)

export type DiskSolverModel = typeof DiskSolverModel.Type

export const initialDiskSolver: DiskSolverModel = []

export const DiskSolverMessage = UiSchema.TaggedEnum({
	SymbolToggled: { symbolId: TbfbDiskSymbolId },
	Reset: {},
})

export type DiskSolverMessage = typeof DiskSolverMessage.Type

export const isDiskSelectionFull = (selected: DiskSolverModel) =>
	selected.length === DISK_SELECTION_SIZE

export const isDiskLocked = (selected: DiskSolverModel, symbolId: TbfbDiskSymbolId) =>
	isDiskSelectionFull(selected) && !selected.includes(symbolId)

export const updateDiskSolver = (
	selected: DiskSolverModel,
	message: DiskSolverMessage,
): DiskSolverModel =>
	DiskSolverMessage.match(message, {
		SymbolToggled: ({ symbolId }): DiskSolverModel => {
			if (selected.includes(symbolId)) return Arr.filter(selected, id => id !== symbolId)

			return isDiskLocked(selected, symbolId) ? selected : [...selected, symbolId]
		},
		Reset: () => initialDiskSolver,
	})

/** Insertion orders for the selection, listed once when several paths agree. */
export const diskInsertionOrders = (selected: DiskSolverModel) =>
	Arr.dedupeWith(
		Arr.map(solveTbfbDiskPuzzle(selected), match => match.order),
		Arr.makeEquivalence((left: TbfbDiskSymbolId, right) => left === right),
	)
