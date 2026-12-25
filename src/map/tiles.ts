import { Array as Arr, Record as Rec, Schema, Number as Num } from "effect"
import manifest from "@/data/map-tiles.gen.json"

/** A layer's name in `public/map-tiles`, such as `terminus/terminus-layer`. */
export const LayerTiles = Schema.Literals(Rec.keys(manifest))

export type LayerTiles = typeof LayerTiles.Type

export interface TileSet {
	/** A hash of the original image. Tile URLs hold it, so browsers can keep a tile forever. */
	readonly version: string
	/** The size of level 0. */
	readonly width: number
	readonly height: number
	/** The deepest level. Level `n` is `2^n` times the size of level 0. */
	readonly maxLevel: number
}

/** The layer's tiles, as `scripts/generate-map-tiles.ts` cut them. */
export const tileSetOf = (layer: LayerTiles): TileSet => manifest[layer]

/** Each level is cut into squares of this size. */
const TILE_SIZE = 512

/** How far a tile reaches into its neighbors, so fractional positions leave no hairline seams. */
const TILE_OVERLAP = 1

/** A rectangle in the pixels of one level's whole image. */
export interface TileRect {
	readonly left: number
	readonly top: number
	readonly width: number
	readonly height: number
}

export interface Tile {
	readonly level: number
	readonly col: number
	readonly row: number
	/** The pixels it holds, overlap included, clamped to the image. */
	readonly rect: TileRect
}

type Size = Pick<TileSet, "width" | "height">

export const levelSize = ({ width, height }: Size, level: number): Size => ({
	width: width * 2 ** level,
	height: height * 2 ** level,
})

const span = (size: number, index: number) => {
	const start = Math.max(0, index * TILE_SIZE - TILE_OVERLAP)

	return { start, length: Math.min(size, (index + 1) * TILE_SIZE + TILE_OVERLAP) - start }
}

/** The tiles of a level that touch a box given in level-0 pixels, or the whole level without one. */
export const tilesIn = (
	base: Size,
	level: number,
	box?: {
		readonly minX: number
		readonly minY: number
		readonly maxX: number
		readonly maxY: number
	},
): ReadonlyArray<Tile> => {
	const { width, height } = levelSize(base, level)

	const indexes = (size: number, min: number, max: number) => {
		const last = Math.ceil(size / TILE_SIZE) - 1

		const at = (position: number) =>
			Num.clamp(Math.floor((position * 2 ** level) / TILE_SIZE), { minimum: 0, maximum: last })

		return Arr.range(at(min), at(max))
	}

	const cols = indexes(width, box?.minX ?? 0, box?.maxX ?? base.width)
	const rows = indexes(height, box?.minY ?? 0, box?.maxY ?? base.height)

	return Arr.flatMap(rows, row =>
		Arr.map(cols, col => {
			const x = span(width, col)
			const y = span(height, row)

			return {
				level,
				col,
				row,
				rect: { left: x.start, top: y.start, width: x.length, height: y.length },
			}
		}),
	)
}

/** Where a tile sits on the map, in shares of it, so it keeps its place at any size. */
export const tileStyle = (base: Size, { level, rect }: Tile): string => {
	const { width, height } = levelSize(base, level)
	const percent = (part: number, whole: number) => `${(part / whole) * 100}%`

	return `left:${percent(rect.left, width)};top:${percent(rect.top, height)};width:${percent(rect.width, width)};height:${percent(rect.height, height)}`
}

/** Names a tile within its layer, `1/2-3`. */
export const tileKey = ({ level, col, row }: Pick<Tile, "level" | "col" | "row">): string =>
	`${level}/${col}-${row}`

const folder = (layer: string, version: string) => `/map-tiles/${layer}/${version}`

export const tileUrl = (layer: string, version: string, tile: Tile): string =>
	`${folder(layer, version)}/${tileKey(tile)}.webp`

/** The blurry stand-in a layer shows until its tiles arrive, under 1 KB. */
export const placeholderUrl = (layer: string, version: string): string =>
	`${folder(layer, version)}/placeholder.webp`
