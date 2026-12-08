import { Schema, String as Str } from "effect"

/**
 * Tiles of a layer. Level 0 is the base size, level `n` is the source scaled to
 * `base × 2^n`, each cut into squares of `TILE_SIZE`. A layer with no sharper
 * source has level 0 only. Each tile reaches `TILE_OVERLAP` pixels into its neighbors, so
 * tiles drawn at fractional screen positions leave no hairline seams.
 */
export const TILE_SIZE = 512

export const TILE_OVERLAP = 1

/**
 * What the browser needs to draw a layer's tiles: `version`, a hash of the source file that
 * tile URLs include, so browsers can cache tiles forever, and the deepest level there is.
 */
export const TileSet = Schema.Struct({ version: Schema.String, maxLevel: Schema.Finite })

export type TileSet = typeof TileSet.Type

/** A rectangle in the pixels of one level's full-size image. */
export interface TileRect {
	readonly left: number
	readonly top: number
	readonly width: number
	readonly height: number
}

/** The deepest level the sharper source fills, 0 when it is no larger than the base. */
export const maxLevelOf = (baseWidth: number, sourceWidth: number): number =>
	Math.max(0, Math.floor(Math.log2(sourceWidth / baseWidth)))

export const levelSize = (base: number, level: number): number => base * 2 ** level

export const tileCount = (size: number): number => Math.ceil(size / TILE_SIZE)

/** The source pixels a tile holds, overlap included, clamped to the image. */
export const tileRect = (
	levelWidth: number,
	levelHeight: number,
	col: number,
	row: number,
): TileRect => {
	const left = Math.max(0, col * TILE_SIZE - TILE_OVERLAP)
	const top = Math.max(0, row * TILE_SIZE - TILE_OVERLAP)
	const right = Math.min(levelWidth, (col + 1) * TILE_SIZE + TILE_OVERLAP)
	const bottom = Math.min(levelHeight, (row + 1) * TILE_SIZE + TILE_OVERLAP)

	return { left, top, width: right - left, height: bottom - top }
}

/** `/layers/a/b.webp`, version `v`, level 1, column 2, row 3 → `/map-tiles/v/layers/a/b/1/2-3.webp`. */
export const tileUrl = (
	image: string,
	version: string,
	level: number,
	col: number,
	row: number,
): string => `/map-tiles/${version}${Str.replace(/\.webp$/, "")(image)}/${level}/${col}-${row}.webp`

/** `/layers/a/b.webp`, version `v` → `/map-tiles/v/layers/a/b/placeholder.webp`. */
export const placeholderUrl = (image: string, version: string): string =>
	`/map-tiles/${version}${Str.replace(/\.webp$/, "")(image)}/placeholder.webp`

/** Every tile up to `maxLevel`. The build writes them all, and the server draws level 0. */
export const allTiles = (base: { width: number; height: number }, maxLevel: number) => {
	const tiles: Array<{ level: number; col: number; row: number; rect: TileRect }> = []

	for (let level = 0; level <= maxLevel; level++) {
		const width = levelSize(base.width, level)
		const height = levelSize(base.height, level)

		for (let row = 0; row < tileCount(height); row++)
			for (let col = 0; col < tileCount(width); col++)
				tiles.push({ level, col, row, rect: tileRect(width, height, col, row) })
	}

	return tiles
}
