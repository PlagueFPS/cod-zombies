import { it } from "@effect/vitest"
import { Array as Arr, Effect, Layer, Number as Num, Order, Schema } from "effect"
import { Component, Mount, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { BrowserCase, TestAnimationFrames, TestMediaQueries } from "effect/ui/html/testing"
import { Case } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { DriveMap } from "@/map/drive-map"
import { REDUCED_MOTION } from "@/utils/constants"

const Message = UiSchema.TaggedEnum({ Settled: {} })

const Map = Html.component({
	name: "Map",
	props: Schema.Struct({ animateZoom: Schema.Boolean }),
	model: Schema.Null,
	message: Message,
}).make({
	init: () => null,
	update: $ => $.model,
	view: h =>
		h.div
			.attrs({ style: "position:fixed;left:0;top:0;width:800px;height:600px" })
			.onMount(
				DriveMap({
					view: { centerX: 512, centerY: 512, zoom: 0 },
					tiles: "astra-malorum/astra-malorum-layer",
					openPlace: null,
					reveal: null,
					animateZoom: h.props.animateZoom,
					animateFlyTo: true,
				}).pipe(Mount.map(() => Message.Settled())),
			)
			.children(
				h.div
					.attrs({ "data-slot": "map-stage", style: "transform-origin:0 0" })
					.children(h.div.attr("data-slot", "map-tiles")),
				h.div
					.attr("data-slot", "map-markers")
					.children(h.button.attrs({ "data-slot": "map-marker", "data-kind": "marker" })),
			),
})

const must = (element: Element | null): HTMLElement => {
	if (!(element instanceof HTMLElement)) throw new Error("The map is missing an element")

	return element
}

interface PointerOptions extends PointerEventInit {
	/** When it happens, in milliseconds. */
	readonly at?: number
	readonly on?: HTMLElement
}

const openMapWith = Effect.fn(function* (animateZoom: boolean) {
	const frames = TestAnimationFrames.make()
	const media = TestMediaQueries.make()

	const FakedMap = Map.pipe(
		Component.provide(
			Layer.mergeAll(
				Layer.succeed(HtmlSubscription.AnimationFrames, frames),
				Layer.succeed(HtmlSubscription.MediaQueries, media),
			),
		),
	)

	const container = document.createElement("div")
	document.body.append(container)
	yield* BrowserCase.mount(Case.make(FakedMap, { map: { props: { animateZoom } } }).map, container)

	const node = must(container.firstElementChild)
	const markers = must(node.querySelector("[data-slot=map-markers]"))
	const marker = must(markers.firstElementChild)
	const stage = must(node.querySelector("[data-slot=map-stage]"))
	const captured = new Set<number>()

	// The browser refuses to capture a pointer that isn't really down.
	node.setPointerCapture = id => void captured.add(id)
	node.hasPointerCapture = id => captured.has(id)

	const fire = (
		type: string,
		x: number,
		y: number,
		{ at = 0, on = node, ...init }: PointerOptions = {},
	) => {
		const event = new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			clientX: x,
			clientY: y,
			pointerId: 1,
			pointerType: "mouse",
			buttons: 1,
			...init,
		})

		Object.defineProperty(event, "timeStamp", { value: at })
		on.dispatchEvent(event)

		return event
	}

	const position = () => {
		const { m41, m42 } = new DOMMatrix(markers.style.transform)

		return { x: m41, y: m42 }
	}

	const start = position()

	return {
		node,
		marker,
		media,
		frame: frames.fire,
		fire,
		touch: (type: string, x: number, y: number, options: PointerOptions = {}) =>
			fire(type, x, y, { pointerType: "touch", ...options }),
		/** How far the map has moved on screen. */
		moved: () => ({ x: position().x - start.x, y: position().y - start.y }),
		/** Turns the wheel by one notch, which zooms in. */
		turnWheel: (init: WheelEventInit = {}) =>
			node.dispatchEvent(
				new WheelEvent("wheel", {
					bubbles: true,
					cancelable: true,
					clientX: 400,
					clientY: 300,
					deltaY: -200,
					...init,
				}),
			),
		scale: () => Num.round(stage.getBoundingClientRect().width / 1024, 2),
		/** Whether a click on the marker reaches it. */
		clicks: (detail = 1) => {
			let reached = false
			marker.addEventListener("click", () => (reached = true), { once: true })
			marker.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail }))

			return reached
		},
	}
})

const openMap = openMapWith(true)

type OpenMap = Effect.Success<typeof openMap>

const STILL = { x: 0, y: 0 }

/** A quick drag of 60 pixels to the right over 60 ms, still held. */
const flick = ({ touch }: OpenMap) => {
	touch("pointerdown", 100, 100)

	for (const step of [1, 2, 3]) touch("pointermove", 100 + step * 20, 100, { at: step * 20 })
}

describe("dragging the map", () => {
	it.effect("follows the pointer once it has moved past a click's wobble", () =>
		Effect.gen(function* () {
			const { fire, moved, node } = yield* openMap

			fire("pointerdown", 100, 100)
			fire("pointermove", 103, 100)
			expect(moved()).toEqual(STILL)
			expect(node.dataset["dragging"]).toBeUndefined()

			fire("pointermove", 123, 90)
			expect(moved()).toEqual({ x: 20, y: -10 })
			expect(node.dataset["dragging"]).toBe("")

			fire("pointerup", 123, 90, { at: 500 })
			expect(node.dataset["dragging"]).toBeUndefined()
			fire("pointermove", 200, 200)
			expect(moved()).toEqual({ x: 20, y: -10 })
		}),
	)

	it.effect("takes a longer wobble for a finger", () =>
		Effect.gen(function* () {
			const { touch, moved } = yield* openMap

			touch("pointerdown", 100, 100)
			touch("pointermove", 109, 100)
			expect(moved()).toEqual(STILL)
			touch("pointermove", 119, 100)
			expect(moved()).toEqual({ x: 10, y: 0 })
		}),
	)

	it.effect("ignores every mouse button but the first", () =>
		Effect.gen(function* () {
			const { fire, moved } = yield* openMap

			fire("pointerdown", 100, 100, { button: 2, buttons: 2 })
			fire("pointermove", 200, 200, { buttons: 2 })
			expect(moved()).toEqual(STILL)
		}),
	)

	it.effect("ends when the mouse was released where the map couldn't see it", () =>
		Effect.gen(function* () {
			const { fire, moved, frame, node } = yield* openMap

			fire("pointerdown", 100, 100)
			fire("pointermove", 120, 100, { at: 20 })
			fire("pointermove", 180, 100, { at: 40, buttons: 0 })
			expect(node.dataset["dragging"]).toBeUndefined()
			frame(16)
			expect(moved()).toEqual({ x: 20, y: 0 })
		}),
	)
})

describe("a click", () => {
	it.effect("reaches a marker after a still press", () =>
		Effect.gen(function* () {
			const { fire, clicks, marker } = yield* openMap

			fire("pointerdown", 100, 100, { on: marker })
			fire("pointermove", 102, 100, { on: marker })
			fire("pointerup", 102, 100, { on: marker })
			expect(clicks()).toBe(true)
		}),
	)

	it.effect("is kept from a marker once after a drag, unless a key made it", () =>
		Effect.gen(function* () {
			const { fire, clicks } = yield* openMap

			fire("pointerdown", 100, 100)
			fire("pointermove", 150, 100)
			fire("pointerup", 150, 100, { at: 500 })
			expect(clicks(0)).toBe(true)
			expect(clicks()).toBe(false)
			expect(clicks()).toBe(true)
		}),
	)

	it.effect("reaches a marker after a new press, though the drag before it sent none", () =>
		Effect.gen(function* () {
			const { fire, clicks } = yield* openMap

			fire("pointerdown", 100, 100)
			fire("pointermove", 150, 100)
			fire("pointerup", 150, 100, { at: 500 })
			fire("pointerdown", 150, 100, { at: 900 })
			fire("pointerup", 150, 100, { at: 950 })
			expect(clicks()).toBe(true)
		}),
	)
})

describe("letting go of a drag", () => {
	it.effect("glides on after a flick, until the next press", () =>
		Effect.gen(function* () {
			const map = yield* openMap

			flick(map)
			map.touch("pointerup", 160, 100, { at: 65 })
			const { x } = map.moved()
			map.frame(16)
			const glided = map.moved().x
			expect(glided).toBeGreaterThan(x)

			map.touch("pointerdown", 300, 300, { at: 100 })
			map.frame(16)
			expect(map.moved().x).toBe(glided)
		}),
	)

	it.effect("stops there after a hold, a cancel, or with reduced motion", () =>
		Effect.gen(function* () {
			for (const [type, at, reduced] of [
				["pointerup", 200, false],
				["pointercancel", 65, false],
				["pointerup", 65, true],
			] as const) {
				const map = yield* openMap
				map.media.set(REDUCED_MOTION, reduced)

				flick(map)
				map.touch(type, 160, 100, { at })
				const stopped = map.moved()
				map.frame(16)
				expect(map.moved()).toEqual(stopped)
			}
		}),
	)
})

describe("tapping twice", () => {
	const tap = (
		{ touch }: OpenMap,
		x: number,
		at: number,
		{ on, drag = 0 }: { readonly on?: HTMLElement; readonly drag?: number } = {},
	) => {
		const target = on === undefined ? {} : { on }
		touch("pointerdown", x, 300, { at, ...target })

		if (drag > 0) touch("pointermove", x + drag, 300, { at: at + 5, ...target })
		touch("pointerup", x + drag, 300, { at: at + 10, ...target })
	}

	const zoomed = (map: OpenMap) => {
		map.frame(50)

		for (let frame = 0; frame < 6; frame++) map.frame(50)

		return map.scale() > 1
	}

	it.effect("zooms in to the next level", () =>
		Effect.gen(function* () {
			const map = yield* openMap

			tap(map, 400, 0)
			expect(zoomed(map)).toBe(false)
			tap(map, 410, 100)
			expect(zoomed(map)).toBe(true)
			expect(map.scale()).toBe(2)

			// The pair is spent, so a third tap starts over.
			tap(map, 410, 200)
			expect(zoomed(map)).toBe(true)
			expect(map.scale()).toBe(2)
		}),
	)

	it.effect("does nothing when the taps are apart, on a marker, or one was a drag", () =>
		Effect.gen(function* () {
			const late = yield* openMap
			tap(late, 400, 0)
			tap(late, 400, 400)
			expect(zoomed(late)).toBe(false)

			const far = yield* openMap
			tap(far, 400, 0)
			tap(far, 500, 200)
			expect(zoomed(far)).toBe(false)

			const onMarker = yield* openMap
			tap(onMarker, 400, 0, { on: onMarker.marker })
			tap(onMarker, 400, 200, { on: onMarker.marker })
			expect(zoomed(onMarker)).toBe(false)

			const dragged = yield* openMap
			tap(dragged, 400, 0)
			tap(dragged, 390, 100, { drag: 15 })
			tap(dragged, 400, 200)
			expect(zoomed(dragged)).toBe(false)
		}),
	)
})

describe("pinching", () => {
	it.effect("zooms by how far the fingers spread", () =>
		Effect.gen(function* () {
			const { touch, scale } = yield* openMap

			touch("pointerdown", 350, 300, { pointerId: 1 })
			touch("pointerdown", 450, 300, { pointerId: 2 })
			touch("pointermove", 300, 300, { pointerId: 1 })
			touch("pointermove", 500, 300, { pointerId: 2 })
			expect(scale()).toBe(2)
		}),
	)

	it.effect("keeps the same spot of the map between the fingers", () =>
		Effect.gen(function* () {
			const { touch, scale, moved } = yield* openMap

			touch("pointerdown", 350, 300, { pointerId: 1 })
			touch("pointerdown", 450, 300, { pointerId: 2 })
			touch("pointermove", 300, 300, { pointerId: 1 })
			touch("pointermove", 500, 300, { pointerId: 2 })
			expect(scale()).toBe(2)
			// The middle of the picture was between them, 512 pixels in. It's now twice as far in.
			expect(moved().x).toBeCloseTo(-512, 0)
			expect(moved().y).toBeCloseTo(-512, 0)
		}),
	)

	it.effect("goes on as a drag with the finger that stays, then blocks the click", () =>
		Effect.gen(function* () {
			const { touch, moved, clicks, frame } = yield* openMap

			touch("pointerdown", 350, 300, { pointerId: 1 })
			touch("pointerdown", 450, 300, { pointerId: 2 })
			touch("pointermove", 460, 300, { pointerId: 2, at: 10 })
			touch("pointerup", 460, 300, { pointerId: 2, at: 20 })
			const before = moved()

			touch("pointermove", 352, 305, { pointerId: 1, at: 30 })
			expect(moved().x - before.x).toBeCloseTo(2, 0)
			expect(moved().y - before.y).toBeCloseTo(5, 0)

			touch("pointerup", 352, 305, { pointerId: 1, at: 40 })
			const after = moved()
			frame(16)
			expect(moved()).toEqual(after)
			expect(clicks()).toBe(false)
		}),
	)

	it.effect("waits while a third finger is down", () =>
		Effect.gen(function* () {
			const { touch, scale, moved } = yield* openMap

			touch("pointerdown", 350, 300, { pointerId: 1 })
			touch("pointerdown", 450, 300, { pointerId: 2 })
			touch("pointerdown", 400, 400, { pointerId: 3 })
			touch("pointermove", 550, 300, { pointerId: 2 })
			expect(scale()).toBe(1)
			expect(moved()).toEqual(STILL)

			touch("pointerup", 400, 400, { pointerId: 3 })
			touch("pointermove", 750, 300, { pointerId: 2 })
			expect(scale()).toBe(2)
		}),
	)
})

describe("turning the wheel", () => {
	/** Every scale the map shows until it stops. */
	const scalesOf = (map: OpenMap) => {
		const seen = [map.scale()]

		for (let frame = 0; frame < 60; frame++) {
			map.frame(16)
			const scale = map.scale()

			if (scale !== seen.at(-1)) seen.push(scale)
		}

		return seen
	}

	it.effect("glides to the zoom it asks for", () =>
		Effect.gen(function* () {
			const jumped = yield* openMapWith(false)
			jumped.turnWheel()

			const map = yield* openMap
			map.turnWheel()
			expect(map.scale()).toBe(1)
			const scales = scalesOf(map)
			expect(scales.length).toBeGreaterThan(5)
			expect(scales).toEqual(Arr.sort(scales, Order.Number))
			expect(scales.at(-1)).toBe(jumped.scale())
		}),
	)

	it.effect("adds a turn mid-glide to the one before", () =>
		Effect.gen(function* () {
			const jumped = yield* openMapWith(false)
			jumped.turnWheel()
			jumped.turnWheel()

			const map = yield* openMap
			map.turnWheel()
			map.frame(16)
			map.turnWheel()
			expect(scalesOf(map).at(-1)).toBe(jumped.scale())
		}),
	)

	it.effect("jumps there with the animation off, with reduced motion, or in a pinch", () =>
		Effect.gen(function* () {
			const off = yield* openMapWith(false)
			off.turnWheel()

			const reduced = yield* openMap
			reduced.media.set(REDUCED_MOTION, true)
			reduced.turnWheel()

			// A trackpad's pinch arrives as a wheel with the control key.
			const pinched = yield* openMap
			pinched.turnWheel({ ctrlKey: true, deltaY: -20 })

			for (const map of [off, reduced, pinched]) {
				expect(map.scale()).toBeGreaterThan(1)
				expect(scalesOf(map)).toHaveLength(1)
			}
		}),
	)
})
