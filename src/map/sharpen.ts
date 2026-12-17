import { Array as Arr, Effect, FiberMap, FiberSet, type Scope } from "effect"
import { tileKey, tileSetOf, tilesIn, tileStyle, tileUrl, type LayerTiles } from "@/map/tiles"
import { scaleOf, type ImageSize, type MapView } from "@/map/view"

/** `zooming` is true while the zoom changes from frame to frame, during a zoom animation or a pinch. */
export type Sharpener = (view: MapView, viewport: ImageSize, zooming: boolean) => void

/** Short, so a sharper tile never reads as lag. Long enough that it doesn't snap in. */
const FADE_MS = 200

/** The tiles drawn this session. They are in the browser's cache, so they appear without a fade. */
const shown = new Set<string>()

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

	/** Draws a decoded tile over the blurrier picture, which shows through until the fade is over. */
	const reveal = async ({ img }: DrawnTile) => {
		container.append(img)

		if (shown.has(img.src)) return
		shown.add(img.src)
		await img.animate({ opacity: [0, 1] }, { duration: FADE_MS, easing: "ease-out" }).finished
	}

	// Ready once it has faded in, so pruning the old level never shows a blank frame. A tile that
	// fails counts as ready too, without its image, so it can't hold the old level forever.
	// The base image shows through where it was.
	const load = (tile: DrawnTile) =>
		Effect.tryPromise(() => tile.img.decode()).pipe(
			Effect.andThen(Effect.tryPromise(() => reveal(tile))),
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
		const scale = scaleOf(view.zoom)
		const reach = { x: viewport.width / 2 / scale, y: viewport.height / 2 / scale }

		// The ratio changes when the window moves to another screen or the page zooms.
		level = levelFor(
			view.zoom,
			container.ownerDocument.defaultView?.devicePixelRatio ?? 1,
			set.maxLevel,
		)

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

		for (const next of visible) {
			const key = tileKey(next)

			// Mid-zoom, the level and the tiles on screen change every frame. Most of those tiles
			// would be dropped before they load, so wait for the zoom to rest.
			if (tiles.has(key) || zooming) continue
			const img = new Image()
			const tile: DrawnTile = { img, level, loaded: false }

			img.alt = ""
			img.draggable = false
			img.decoding = "async"
			img.style.cssText = `${tileStyle(set, next)};z-index:${level}`
			img.src = tileUrl(layer, set.version, next)
			run(FiberMap.run(loading, key, load(tile)))
			tiles.set(key, tile)
		}

		prune()
	}
})
