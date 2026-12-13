import { Array as Arr, Effect, FiberMap, FiberSet, type Scope } from "effect"
import { tileKey, tileSetOf, tilesIn, tileUrl, type LayerTiles } from "@/map/tiles"
import { scaleOf, type ImageSize, type MapView } from "@/map/view"

/**
 * Loads the tiles a view needs. `zooming` is true while fingers change the zoom, when only a level
 * that lasts gets its tiles. `ahead` is true for a view the map is still heading to, when the tiles
 * on screen stay until it gets there.
 */
export type Sharpener = (
	view: MapView,
	viewport: ImageSize,
	move?: { readonly zooming: boolean; readonly ahead: boolean },
) => void

interface DrawnTile {
	readonly img: HTMLImageElement
	readonly level: number
	loaded: boolean
}

/**
 * How far, in levels, a tile may stretch before the next level loads. A quarter of a level is a
 * stretch of 19%, which is hard to see, and the next level is four times the bytes.
 */
const LEVEL_SLACK = 0.25

/**
 * How long, in milliseconds, a pinch stays on a level before its tiles load. A faster one passes
 * most levels, whose tiles would be dropped before they load.
 */
const LEVEL_HOLD_MS = 150

/** The level whose pixels match the screen's at a zoom. */
export const levelFor = (zoom: number, pixelRatio: number, maxLevel: number): number =>
	Math.min(maxLevel, Math.max(0, Math.ceil(Math.log2(scaleOf(zoom) * pixelRatio) - LEVEL_SLACK)))

/**
 * Draws the tiles on screen at the level the zoom needs. The page already holds level 0, which
 * stays under them. A tile pruned or still loading when the scope closes stops loading.
 */
export const sharpenerFor = Effect.fnUntraced(function* (
	container: HTMLElement,
	layer: LayerTiles,
): Effect.fn.Return<Sharpener, never, Scope.Scope> {
	const set = tileSetOf(layer)
	const run = yield* FiberSet.makeRuntime()
	// Each loading tile by key, so pruning a tile stops its download.
	const loading = yield* FiberMap.make<string>()
	const tiles = new Map<string, DrawnTile>()

	let level = 0
	let levelSince = 0
	let wanted = new Set<string>()
	let arriving = false

	// Tiles of an old level stay until the current level's tiles have all loaded,
	// so a level change never falls back to the blurry base image.
	const prune = () => {
		if (arriving) return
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
	const load = (tile: DrawnTile) =>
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

	return (view, viewport, { zooming, ahead } = { zooming: false, ahead: false }) => {
		const scale = scaleOf(view.zoom)
		const reach = { x: viewport.width / 2 / scale, y: viewport.height / 2 / scale }

		// The ratio changes when the window moves to another screen or the page zooms.
		const pixelRatio = container.ownerDocument.defaultView?.devicePixelRatio ?? 1
		const next = levelFor(view.zoom, pixelRatio, set.maxLevel)
		const now = performance.now()

		if (next !== level) levelSince = now
		level = next
		const isPassing = zooming && now - levelSince < LEVEL_HOLD_MS

		const visible =
			level === 0
				? []
				: tilesIn(set, level, {
						minX: view.centerX - reach.x,
						minY: view.centerY - reach.y,
						maxX: view.centerX + reach.x,
						maxY: view.centerY + reach.y,
					})

		wanted = new Set(Arr.map(visible, tileKey))

		for (const tile of visible) {
			const key = tileKey(tile)

			if (tiles.has(key) || isPassing) continue
			const { left, top, width, height } = tile.rect
			const factor = 2 ** level
			const img = new Image()
			const drawnTile: DrawnTile = { img, level, loaded: false }

			img.alt = ""
			img.draggable = false
			img.decoding = "async"
			// One image pixel per screen pixel, then scaled into place. While the map moves, each tile
			// is a layer, which Safari draws at this size and stretches. Whole, as browsers round it.
			const drawn = { x: Math.ceil(width / pixelRatio), y: Math.ceil(height / pixelRatio) }
			img.style.cssText = `width:${drawn.x}px;height:${drawn.y}px;transform:translate(${left / factor}px,${top / factor}px) scale(${width / factor / drawn.x},${height / factor / drawn.y});z-index:${level}`
			img.src = tileUrl(layer, set.version, tile)
			run(FiberMap.run(loading, key, load(drawnTile)))
			container.append(img)
			tiles.set(key, drawnTile)
		}

		arriving = ahead
		prune()
	}
})
