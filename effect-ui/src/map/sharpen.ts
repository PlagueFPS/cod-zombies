import {
	TILE_SIZE,
	levelSize,
	maxLevelOf,
	tileCount,
	tileRect,
	tileUrl,
	type SharperSource,
} from "./tiles"
import { scaleOf, type MapView } from "./view"

export interface SharpenLayer {
	readonly image: string
	readonly width: number
	readonly height: number
	readonly sharper: SharperSource | null
}

interface Viewport {
	readonly width: number
	readonly height: number
}

/** `zooming` is true while the zoom changes from frame to frame, during a zoom animation or a pinch. */
export type Sharpener = (view: MapView, viewport: Viewport, zooming: boolean) => void

/** Screen pixels per base image pixel. Above 1, the base image is stretched. */
const densityOf = (view: MapView): number => scaleOf(view.zoom) * window.devicePixelRatio

interface Tile {
	readonly img: HTMLImageElement
	readonly level: number
	loaded: boolean
}

const tiled = (stage: HTMLElement, layer: SharpenLayer, sharper: SharperSource): Sharpener => {
	const container = stage.querySelector<HTMLElement>(":scope > .map-tiles")

	if (container === null) return () => undefined
	const maxLevel = maxLevelOf(layer.width, sharper)
	const tiles = new Map<string, Tile>()
	let level = 0
	let wanted = new Set<string>()

	// Tiles of an old level stay until the current level's tiles have all loaded,
	// so a level change never falls back to the blurry base image.
	const prune = () => {
		const complete = [...wanted].every(key => tiles.get(key)?.loaded === true)

		for (const [key, tile] of tiles) {
			if (wanted.has(key) || (tile.level !== level && !complete)) continue
			tile.img.remove()
			tiles.delete(key)
		}
	}

	return (view, viewport, zooming) => {
		level = Math.min(maxLevel, Math.max(0, Math.ceil(Math.log2(densityOf(view)))))
		wanted = new Set()

		if (level > 0) {
			const scale = scaleOf(view.zoom)
			const factor = 2 ** level
			const width = levelSize(layer.width, level)
			const height = levelSize(layer.height, level)
			const cols = tileCount(width)
			const rows = tileCount(height)

			const cell = (base: number, count: number) =>
				Math.min(count - 1, Math.max(0, Math.floor((base * factor) / TILE_SIZE)))

			const col0 = cell(view.centerX - viewport.width / 2 / scale, cols)
			const col1 = cell(view.centerX + viewport.width / 2 / scale, cols)
			const row0 = cell(view.centerY - viewport.height / 2 / scale, rows)
			const row1 = cell(view.centerY + viewport.height / 2 / scale, rows)

			for (let row = row0; row <= row1; row++)
				for (let col = col0; col <= col1; col++) {
					const key = `${level}/${col}-${row}`

					wanted.add(key)

					// Mid-zoom, the level and the tiles on screen change every frame. Most of
					// those tiles would be dropped before they load, so wait for the zoom to rest.
					if (tiles.has(key) || zooming) continue
					const rect = tileRect(width, height, col, row)
					const img = new Image()
					const tile: Tile = { img, level, loaded: false }

					img.alt = ""
					img.draggable = false
					img.decoding = "async"
					img.style.cssText = `left:${rect.left / factor}px;top:${rect.top / factor}px;width:${rect.width / factor}px;height:${rect.height / factor}px;z-index:${level}`
					img.src = tileUrl(layer.image, sharper.version, level, col, row)
					// Ready once decoded, so pruning the old level never shows a blank frame. A tile
					// that fails counts as ready too, without its image, so it can't hold the old
					// level forever. The base image shows through where it was.
					img.decode().then(
						() => {
							tile.loaded = true
							prune()
						},
						() => {
							tile.loaded = true
							img.remove()
							prune()
						},
					)
					container.append(img)
					tiles.set(key, tile)
				}
		}

		prune()
	}
}

/**
 * Draws the tiles of the layer's sharper source that are on screen, at the level the
 * zoom needs, over the base image. Does nothing for a layer without a sharper source.
 */
export const sharpenerFor = (stage: HTMLElement, layer: SharpenLayer): Sharpener =>
	layer.sharper === null ? () => undefined : tiled(stage, layer, layer.sharper)
