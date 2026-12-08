import { Array as Arr, Effect, FiberMap, FiberSet, type Scope } from "effect"
import { TILE_SIZE, levelSize, tileCount, tileRect, tileUrl, type TileSet } from "./tiles"
import { scaleOf, type ImageSize, type MapView } from "./view"

export interface SharpenLayer extends ImageSize {
	readonly image: string
	readonly tiles: TileSet | null
}

/** `zooming` is true while the zoom changes from frame to frame, during a zoom animation or a pinch. */
export type Sharpener = (view: MapView, viewport: ImageSize, zooming: boolean) => void

interface Tile {
	readonly img: HTMLImageElement
	readonly level: number
	loaded: boolean
}

/**
 * Draws the layer's tiles that are on screen: level 0 always, and over it the sharper level
 * the zoom needs. The server already drew the level-0 tiles in `.map-base`, which stay.
 * A tile pruned or still loading when the scope closes stops loading.
 */
export const sharpenerFor = Effect.fnUntraced(function* (
	stage: HTMLElement,
	layer: SharpenLayer,
): Effect.fn.Return<Sharpener, never, Scope.Scope> {
	const container = stage.querySelector<HTMLElement>(":scope > .map-tiles")

	if (layer.tiles === null || container === null) return () => undefined
	const { version, maxLevel } = layer.tiles
	const run = yield* FiberSet.makeRuntime()
	// Each loading tile by key, so pruning a tile stops its download.
	const loading = yield* FiberMap.make<string>()
	const tiles = new Map<string, Tile>()

	const drawn = new Set(
		Arr.map([...stage.querySelectorAll(":scope > .map-base > img")], img =>
			img.getAttribute("data-tile"),
		),
	)

	let level = 0
	let wanted = new Set<string>()

	// Tiles of an old level stay until the current level's tiles have all loaded,
	// so a level change never falls back to the blurry base image.
	const prune = () => {
		const complete = Arr.every([...wanted], key => tiles.get(key)?.loaded === true)

		for (const [key, tile] of tiles) {
			if (wanted.has(key) || (tile.level !== level && !complete)) continue
			tile.img.remove()
			tiles.delete(key)
			run(FiberMap.remove(loading, key))
		}
	}

	// Ready once decoded, so pruning the old level never shows a blank frame. A tile that
	// fails counts as ready too, without its image, so it can't hold the old level forever.
	// The base image shows through where it was.
	const load = (tile: Tile) =>
		Effect.tryPromise(() => tile.img.decode()).pipe(
			Effect.catch(() => Effect.sync(() => tile.img.remove())),
			Effect.andThen(
				Effect.sync(() => {
					tile.loaded = true
					prune()
				}),
			),
			Effect.onInterrupt(() =>
				Effect.sync(() => {
					tile.img.src = ""
					tile.img.remove()
				}),
			),
		)

	return (view, viewport, zooming) => {
		// The ratio changes when the window moves to another screen or the page zooms.
		const pixelRatio = stage.ownerDocument.defaultView?.devicePixelRatio ?? 1
		// Screen pixels per base pixel. Each level doubles the pixels, so it covers one doubling.
		level = Math.min(maxLevel, Math.max(0, Math.ceil(Math.log2(scaleOf(view.zoom) * pixelRatio))))
		wanted = new Set()

		// Level 0 fills the screen fast. A sharper level then loads over it.
		for (const tileLevel of level > 0 ? [0, level] : [0]) {
			const scale = scaleOf(view.zoom)
			const factor = 2 ** tileLevel
			const width = levelSize(layer.width, tileLevel)
			const height = levelSize(layer.height, tileLevel)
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
					const key = `${tileLevel}/${col}-${row}`

					if (drawn.has(key)) continue
					wanted.add(key)

					// Mid-zoom, the level and the tiles on screen change every frame. Most of
					// those tiles would be dropped before they load, so wait for the zoom to rest.
					if (tiles.has(key) || zooming) continue
					const rect = tileRect(width, height, col, row)
					const img = new Image()
					const tile: Tile = { img, level: tileLevel, loaded: false }

					img.alt = ""
					img.draggable = false
					img.decoding = "async"
					img.style.cssText = `left:${rect.left / factor}px;top:${rect.top / factor}px;width:${rect.width / factor}px;height:${rect.height / factor}px;z-index:${tileLevel}`
					img.src = tileUrl(layer.image, version, tileLevel, col, row)
					run(FiberMap.run(loading, key, load(tile)))
					container.append(img)
					tiles.set(key, tile)
				}
		}

		prune()
	}
})
