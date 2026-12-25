import { it } from "@effect/vitest"
import { Array as Arr, Effect } from "effect"
import { TestClock } from "effect/testing"
import { TestAnimationFrames } from "effect/ui/html/testing"
import { describe, expect, vi } from "vite-plus/test"
import { sharpenerFor } from "@/map/sharpen"
import { tileSetOf, type LayerTiles } from "@/map/tiles"

const viewport = { width: 400, height: 400 }

/** Each test takes a layer of its own, as a tile fades in only once a session. */
const openLayer = Effect.fnUntraced(function* (layer: LayerTiles) {
	const container = document.createElement("div")
	document.body.append(container)
	const sharpen = yield* sharpenerFor(container, layer)
	const { width, height } = tileSetOf(layer)

	const at = (zoom: number, zooming = false) =>
		sharpen({ centerX: width / 2, centerY: height / 2, zoom }, viewport, zooming)

	const tiles = () => [...container.querySelectorAll("img")]
	const levels = () => new Set(Arr.map(tiles(), ({ style }) => Number(style.zIndex)))

	const drawn = (level: number) =>
		Effect.promise(() => vi.waitFor(() => expect(levels()).toContain(level)))

	return { at, tiles, levels, drawn }
})

describe("a sharper tile", () => {
	it.effect("fades in the first time only", () =>
		Effect.gen(function* () {
			const { at, tiles, drawn } = yield* openLayer("terminus/terminus-layer")

			at(1)
			yield* drawn(1)
			const [tile] = tiles()
			expect(tile?.style.opacity).toBe("0")

			yield* TestAnimationFrames.fire(100)
			expect(Number(tile?.style.opacity)).toBeCloseTo(0.75)
			yield* TestAnimationFrames.fire(100)
			expect(tile?.style.opacity).toBe("1")

			at(0)
			expect(tiles()).toHaveLength(0)
			at(1)
			yield* drawn(1)
			expect(tiles()[0]?.style.opacity).toBe("")
		}).pipe(Effect.provide(TestAnimationFrames.layer)),
	)

	it.effect("covers the level before it until it has faded in", () =>
		Effect.gen(function* () {
			const { at, levels, drawn } = yield* openLayer("astra-malorum/astra-malorum-layer")

			at(1)
			yield* drawn(1)
			at(2)
			yield* drawn(2)
			expect(levels()).toEqual(new Set([1, 2]))

			const frames = yield* TestAnimationFrames.TestAnimationFrames
			yield* Effect.promise(() =>
				vi.waitFor(() => {
					frames.fire(200)
					expect(levels()).toEqual(new Set([2]))
				}),
			)
		}).pipe(Effect.provide(TestAnimationFrames.layer)),
	)

	it.effect("waits for a zoom to rest", () =>
		Effect.gen(function* () {
			const { at, tiles, drawn } = yield* openLayer("astra-malorum/astra-malorum-mars-layer")

			at(1, true)
			yield* TestClock.withLive(Effect.sleep("100 millis"))
			expect(tiles()).toHaveLength(0)

			at(1)
			yield* drawn(1)
		}).pipe(Effect.provide(TestAnimationFrames.layer)),
	)
})
