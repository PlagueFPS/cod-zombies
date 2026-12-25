import { Array as Arr, Effect, FiberMap, FiberSet, type Scope, Number as Num } from "effect"
import { tileKey, tileSetOf, tilesIn, tileStyle, tileUrl, type LayerTiles } from "@/map/tiles"
import { scaleOf, type ImageSize, type MapView } from "@/map/view"
import { drawOverFrames } from "@/utils/frames"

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
	Num.clamp(Math.ceil(Math.log2(scaleOf(zoom) * pixelRatio) - LEVEL_SLACK), {
		minimum: 0,
		maximum: maxLevel,
	})

/**
 * The drawn tiles to take away. Those of another level stay until every wanted tile has loaded, so
 * a level change never falls back to the blurry base image.
 */
export const staleTiles = (
	drawn: ReadonlyMap<string, Pick<DrawnTile, "level" | "loaded">>,
	wanted: ReadonlySet<string>,
	level: number,
): ReadonlyArray<string> => {
	const isCovered = Arr.every([...wanted], key => drawn.get(key)?.loaded === true)

	return Arr.filter(
		[...drawn.keys()],
		key => !wanted.has(key) && (isCovered || drawn.get(key)?.level === level),
	)
}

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

	const prune = () => {
		for (const key of staleTiles(tiles, wanted, level)) {
			tiles.get(key)?.img.remove()
			tiles.delete(key)
			loading.pipe(FiberMap.remove(key), run)
		}
	}

	/** Draws a decoded tile over the blurrier picture, which shows through until the fade is over. */
	const reveal = ({ img }: DrawnTile) =>
		Effect.suspend(() => {
			container.append(img)

			if (shown.has(img.src)) return Effect.void
			shown.add(img.src)

			return drawOverFrames(FADE_MS, progress => {
				img.style.opacity = String(1 - (1 - progress) ** 2)
			})
		})

	// Ready once it has faded in, so pruning the old level never shows a blank frame. A tile that
	// fails counts as ready too, without its image, so it can't hold the old level forever.
	// The base image shows through where it was.
	const load = (tile: DrawnTile) =>
		Effect.tryPromise(() => tile.img.decode()).pipe(
			Effect.andThen(reveal(tile)),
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
