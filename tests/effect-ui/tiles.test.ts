import { Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	TILE_OVERLAP,
	allTiles,
	centerTiles,
	maxLevelOf,
	tileRect,
} from "../../effect-ui/src/map/tiles"

const base = { width: 2048, height: 2048 }

describe("allTiles", () => {
	test("covers every pixel of each level with no gaps", () => {
		const tiles = allTiles(base, maxLevelOf(2048, 4096))
		const covered = new Uint8Array(4096 * 4096)

		for (const { rect } of tiles)
			for (let y = rect.top; y < rect.top + rect.height; y++)
				covered.fill(1, y * 4096 + rect.left, y * 4096 + rect.left + rect.width)

		expect(covered.every(pixel => pixel === 1)).toBe(true)
	})

	test("makes level 0 only when the source is no larger than the base", () => {
		const tiles = allTiles(base, maxLevelOf(2048, 2048))

		expect(tiles).toHaveLength(16)
		expect(Arr.every(tiles, tile => tile.level === 0)).toBe(true)
		expect(maxLevelOf(2048, 8192)).toBe(2)
	})
})

describe("tileRect", () => {
	test("overlaps inner neighbors and stops at the image edge", () => {
		expect(tileRect(4096, 4096, 0, 0)).toEqual({
			left: 0,
			top: 0,
			width: 512 + TILE_OVERLAP,
			height: 512 + TILE_OVERLAP,
		})
		expect(tileRect(4096, 4096, 7, 7)).toEqual({
			left: 7 * 512 - TILE_OVERLAP,
			top: 7 * 512 - TILE_OVERLAP,
			width: 512 + TILE_OVERLAP,
			height: 512 + TILE_OVERLAP,
		})
	})
})

describe("centerTiles", () => {
	test("are the level-0 tiles that cover a phone screen at the opening view", () => {
		// A 390 by 844 screen at zoom 0, centered on a 2048 square map.
		expect(Arr.map(centerTiles(base), ({ col, row }) => `${col}-${row}`)).toEqual([
			"1-1",
			"2-1",
			"1-2",
			"2-2",
		])
	})
})
