import { describe, expect, test } from "vite-plus/test"
import { TILE_OVERLAP, allTiles, maxLevelOf, tileRect } from "../../effect-ui/src/map/tiles"

const base = { width: 2048, height: 2048 }

const sharper = { src: "/layers/x@2x.webp", version: "v", width: 4096, height: 4096 }

describe("allTiles", () => {
	test("covers every pixel of each level with no gaps", () => {
		const tiles = allTiles(base, sharper)
		const covered = new Uint8Array(4096 * 4096)

		for (const { rect } of tiles)
			for (let y = rect.top; y < rect.top + rect.height; y++)
				covered.fill(1, y * 4096 + rect.left, y * 4096 + rect.left + rect.width)

		expect(covered.every(pixel => pixel === 1)).toBe(true)
	})

	test("makes no levels when the source is no larger than the base", () => {
		expect(allTiles(base, { ...sharper, width: 2048, height: 2048 })).toEqual([])
		expect(maxLevelOf(2048, { ...sharper, width: 8192, height: 8192 })).toBe(2)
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
