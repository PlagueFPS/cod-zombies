import { Array as Arr, HashSet, Schema } from "effect"

export const TbfbDiskSymbolId = Schema.Literals([
	"x",
	"n",
	"four-triangles",
	"corner-brackets",
	"chevron",
	"wings-diamond",
	"triple-slash",
	"plus",
	"eagle",
	"lambda",
	"wings-triangle",
	"chevron-bar",
])

export type TbfbDiskSymbolId = typeof TbfbDiskSymbolId.Type

export const TBFB_DISK_PATHS = [
	{
		id: 1,
		symbols: ["n", "four-triangles", "corner-brackets", "chevron", "x", "wings-diamond"],
	},
	{
		id: 2,
		symbols: ["triple-slash", "wings-diamond", "eagle", "lambda", "plus", "n"],
	},
	{
		id: 3,
		symbols: ["lambda", "wings-triangle", "plus", "eagle", "triple-slash", "n"],
	},
	{
		id: 4,
		symbols: ["lambda", "chevron", "corner-brackets", "x", "wings-diamond", "four-triangles"],
	},
	{
		id: 5,
		symbols: ["n", "chevron-bar", "corner-brackets", "four-triangles", "x", "wings-diamond"],
	},
	{
		id: 6,
		symbols: ["chevron", "chevron-bar", "x", "four-triangles", "wings-diamond", "eagle"],
	},
] as const satisfies readonly {
	id: number
	symbols: readonly TbfbDiskSymbolId[]
}[]

export type TbfbDiskPathMatch = {
	path: number
	order: TbfbDiskSymbolId[]
}

export const DISK_SELECTION_SIZE = 4

/** Insertion order is the picked symbols in the order they appear on the path. */
export function solveTbfbDiskPuzzle(
	selected: readonly TbfbDiskSymbolId[],
): readonly TbfbDiskPathMatch[] {
	if (selected.length !== DISK_SELECTION_SIZE) return []

	const picked = HashSet.fromIterable(selected)

	if (HashSet.size(picked) !== DISK_SELECTION_SIZE) return []

	return Arr.flatMap(TBFB_DISK_PATHS, path => {
		const order = Arr.filter(path.symbols, symbol => HashSet.has(picked, symbol))

		if (order.length !== DISK_SELECTION_SIZE) return []

		return [{ path: path.id, order: [...order] }]
	})
}

/** The insertion orders of the picked symbols, listed once when several paths agree. */
export const diskInsertionOrders = (selected: ReadonlyArray<TbfbDiskSymbolId>) =>
	Arr.dedupeWith(
		Arr.map(solveTbfbDiskPuzzle(selected), match => match.order),
		Arr.makeEquivalence((left: TbfbDiskSymbolId, right) => left === right),
	)
