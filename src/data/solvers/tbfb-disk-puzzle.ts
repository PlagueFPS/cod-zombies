import type { TbfbDiskSymbolId } from "@/data/solvers/tbfb-disk-paths"
import { Array as Arr, Option } from "effect"

/** The symbols in the order the puzzle shows them. `paths` are drawn in a 62 by 62 box. */
export const TBFB_DISK_SYMBOLS = [
	{
		id: "x",
		label: "X",
		paths: [
			"M6 15 L20 15 L28 24 L21 31 Z",
			"M42 15 L56 15 L41 31 L34 24 Z",
			"M6 47 L21 31 L28 38 L20 47 Z",
			"M42 47 L56 47 L41 31 L34 38 Z",
			"M31 26 L36 31.5 L31 37 L25.5 31.5 Z",
		],
	},
	{
		id: "n",
		label: "Slanted N",
		paths: ["M3 10 L20 27 L20 49 L3 49 Z", "M21 10 L59 49 L42 49 L21 27 Z"],
	},
	{
		id: "four-triangles",
		label: "Four triangles",
		paths: [
			"M9 28 L27 28 L27 9 Z",
			"M33 9 L33 28 L52 28 Z",
			"M9 35 L27 54 L27 35 Z",
			"M33 35 L52 35 L33 54 Z",
		],
	},
	{
		id: "corner-brackets",
		label: "Corner brackets",
		paths: [
			"M26 8 L20 14 L20 21 L13 21 L7 27 L26 27 Z",
			"M36 8 L42 14 L42 21 L49 21 L55 27 L36 27 Z",
			"M26 55 L20 49 L20 42 L13 42 L7 36 L26 36 Z",
			"M36 55 L42 49 L42 42 L49 42 L55 36 L36 36 Z",
		],
	},
	{
		id: "chevron",
		label: "Chevron",
		paths: ["M5 16 L7 16 L31 40 L55 16 L57 16 L57 32 L35 54 L27 54 L5 32 Z"],
	},
	{
		id: "wings-diamond",
		label: "Wings and diamond",
		paths: [
			"M11 12 L31 32 L21 42 L11 32 Z",
			"M51 12 L31 32 L41 42 L51 32 Z",
			"M31 38 L40 47 L31 57 L23 47 Z",
		],
	},
	{
		id: "triple-slash",
		label: "Three slashes",
		paths: [
			"M3 17 L28 43 L3 43 Z",
			"M19 17 L44 43 L33 43 L19 27 Z",
			"M34 16 L60 43 L49 43 L34 26 Z",
		],
	},
	{
		id: "plus",
		label: "Skewed plus",
		paths: [
			"M24 8 L31 8 L38 14 L38 24 L54 24 L54 32 L48 38 L38 38 L38 55 L31 55 L24 48 L24 38 L7 38 L7 32 L15 24 L24 24 Z",
		],
	},
	{
		id: "eagle",
		label: "Eagle",
		paths: [
			"M10 18 L14 22 L31 40 L49 22 L53 18 L53 32 L40 46 L42 50 L21 50 L23 46 L10 32 Z",
			"M31 22 L38 28 L31 35 L25 28 Z",
		],
	},
	{
		id: "lambda",
		label: "Lambda",
		paths: ["M39 10 L2 47 L19 47 L39 27 Z", "M32 34 L48 34 L60 47 L44 47 Z"],
	},
	{
		id: "wings-triangle",
		label: "Wings and triangle",
		paths: [
			"M10 15 L30 33 L28 38 L18 38 L10 30 Z",
			"M52 15 L32 33 L34 38 L44 38 L52 30 Z",
			"M21 52 L31 41 L42 52 Z",
		],
	},
	{
		id: "chevron-bar",
		label: "Chevron bar",
		paths: ["M5 13 L25 32 L45 13 L45 29 L38 36 L45 36 L55 48 L10 48 L17 40 L5 29 Z"],
	},
] as const satisfies readonly {
	id: TbfbDiskSymbolId
	label: string
	paths: readonly string[]
}[]

export type TbfbDiskSymbol = (typeof TBFB_DISK_SYMBOLS)[number]

export const getTbfbDiskSymbol = (id: TbfbDiskSymbolId): TbfbDiskSymbol =>
	Arr.findFirst(TBFB_DISK_SYMBOLS, symbol => symbol.id === id).pipe(
		Option.getOrThrowWith(() => new Error(`Unknown disk symbol: ${id}`)),
	)
