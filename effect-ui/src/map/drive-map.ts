import { Effect, Match, Queue, Schema, Stream } from "effect"
import { Mount } from "effect/ui"
import { sharpenerFor } from "./sharpen"
import {
	MapView,
	PAN_STEP_PX,
	centered,
	dragBy,
	interpolate,
	sameView,
	layerTranslate,
	scaleOf,
	stageTransform,
	zoomAround,
	zoomToNextWholeLevel,
	type ImageSize,
	type MapView as View,
	type OffsetFromCenter,
} from "./view"

const MOUSE_DRAG_THRESHOLD_PX = 4

const TOUCH_DRAG_THRESHOLD_PX = 10

const ANIMATION_MS = 250

const WHEEL_SETTLE_MS = 150

const REST_MS = 150

const MIN_GLIDE_PX_PER_MS = 0.15

const GLIDE_DECAY_PER_MS = 0.995

// How far from the viewport's edges a focused marker must sit, clear of the controls.
const REVEAL_MARGIN_PX = 96

// A release this long after the last move is a stop, not a fling.
const FLING_WINDOW_MS = 80

// Caps a frame's step, so a frame after a stall doesn't jump.
const MAX_FRAME_MS = 50

interface Sample {
	readonly x: number
	readonly y: number
	readonly t: number
}

const easeOut = (t: number) => 1 - (1 - t) ** 3

const PX_PER_WHEEL_LINE = 16

const PX_PER_WHEEL_PAGE = 400

const DELTA_MODE_LINE = 1

const DELTA_MODE_PAGE = 2

const wheelPixels = (event: WheelEvent) =>
	event.deltaY *
	Match.value(event.deltaMode).pipe(
		Match.when(DELTA_MODE_LINE, () => PX_PER_WHEEL_LINE),
		Match.when(DELTA_MODE_PAGE, () => PX_PER_WHEEL_PAGE),
		Match.orElse(() => 1),
	)

export const DriveMap = Mount.makeStream(
	"DriveMap",
	{
		args: {
			view: MapView,
			width: Schema.Number,
			height: Schema.Number,
			image: Schema.String,
			sharper: Schema.NullOr(
				Schema.Struct({
					src: Schema.String,
					version: Schema.String,
					width: Schema.Number,
					height: Schema.Number,
				}),
			),
		},
	},
	(node: HTMLElement, initial, changes) =>
		Stream.callback<View>(
			Effect.fnUntraced(function* (queue) {
				let image: ImageSize = { width: initial.width, height: initial.height }
				let view = initial.view
				// The last view the page knows about, from a settle or from its args.
				let reported = initial.view
				// Where the running animation ends, so a key pressed mid-animation steps from there.
				let goal: View | null = null
				let frame = 0
				let wheelTimer: ReturnType<typeof setTimeout> | undefined
				let restTimer: ReturnType<typeof setTimeout> | undefined
				const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")

				const stage = node.querySelector<HTMLElement>(":scope > .map-stage")
				const markers = node.querySelector<HTMLElement>(":scope > .map-markers")

				if (stage === null || markers === null)
					return yield* Effect.die(new Error("DriveMap needs .map-stage and .map-markers"))

				let markersScale = Number.NaN

				const sharpen = sharpenerFor(stage, initial)
				let viewport = { width: node.clientWidth, height: node.clientHeight }

				const resizes = new ResizeObserver(() => {
					viewport = { width: node.clientWidth, height: node.clientHeight }
					sharpen(view, viewport, false)
				})

				const place = (next: View) => {
					const scale = scaleOf(next.zoom)

					sharpen(next, viewport, next.zoom !== view.zoom)

					stage.style.transform = stageTransform(next)
					markers.style.transform = layerTranslate(next)

					if (scale !== markersScale) {
						markers.style.width = `${image.width * scale}px`
						markers.style.height = `${image.height * scale}px`
						markersScale = scale
					}

					view = next
				}

				const write = (next: View) => {
					place(next)
					node.dataset.moving = ""
					clearTimeout(restTimer)
					restTimer = setTimeout(() => {
						delete node.dataset.moving
						sharpen(view, viewport, false)
					}, REST_MS)
				}

				place(view)

				// Tells the page the view, once per change. Safe to call after any gesture ends,
				// including one cut short.
				const settle = () => {
					if (sameView(view, reported)) return
					reported = view
					Queue.offerUnsafe(queue, view)
				}

				const stop = () => {
					cancelAnimationFrame(frame)
					clearTimeout(wheelTimer)
					goal = null
				}

				/** Runs `step` once a frame with the time since the last one, until it returns false. */
				const everyFrame = (step: (dt: number) => boolean) => {
					let last: number | undefined

					const tick = (now: number) => {
						const dt = Math.min(MAX_FRAME_MS, Math.max(0, now - (last ?? now)))
						last = now

						if (step(dt)) frame = requestAnimationFrame(tick)
						else settle()
					}

					frame = requestAnimationFrame(tick)
				}

				const animateTo = (target: View) => {
					stop()

					if (reducedMotion.matches) {
						write(target)
						settle()

						return
					}

					const from = view
					let elapsed = 0
					goal = target

					everyFrame(dt => {
						elapsed += dt
						const t = Math.min(1, elapsed / ANIMATION_MS)
						write(interpolate(from, target, easeOut(t)))

						if (t === 1) goal = null

						return t < 1
					})
				}

				const glide = (vx: number, vy: number) =>
					everyFrame(dt => {
						const decay = GLIDE_DECAY_PER_MS ** dt
						vx *= decay
						vy *= decay
						const next = dragBy(view, { dx: vx * dt, dy: vy * dt }, image)
						// At the edge of the image the view stops changing before the speed runs out.
						const moving = !sameView(next, view)
						write(next)

						return moving && Math.hypot(vx, vy) > 0.02
					})

				const offsetOf = (clientX: number, clientY: number): OffsetFromCenter => {
					const box = node.getBoundingClientRect()

					return {
						dx: clientX - (box.left + box.width / 2),
						dy: clientY - (box.top + box.height / 2),
					}
				}

				const pointers = new Map<number, { x: number; y: number }>()
				let travelled = 0
				let dragThreshold = MOUSE_DRAG_THRESHOLD_PX
				let samples: Array<Sample> = []
				// The click that ends a drag, which must not reach the marker under the pointer.
				let swallowClick = false

				const onPointerDown = (event: PointerEvent) => {
					if (event.pointerType === "mouse" && event.button !== 0) return
					stop()
					swallowClick = false
					pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })

					if (pointers.size === 1) {
						travelled = 0
						dragThreshold =
							event.pointerType === "mouse" ? MOUSE_DRAG_THRESHOLD_PX : TOUCH_DRAG_THRESHOLD_PX
						samples = [{ x: event.clientX, y: event.clientY, t: event.timeStamp }]
					}
				}

				const onPointerMove = (event: PointerEvent) => {
					const previous = pointers.get(event.pointerId)

					if (previous === undefined) return
					const current = { x: event.clientX, y: event.clientY }

					if (pointers.size === 1) {
						const dx = current.x - previous.x
						const dy = current.y - previous.y
						travelled += Math.hypot(dx, dy)

						// Capture only once it's a drag, so a tap still clicks the marker under it.
						if (travelled > dragThreshold && !node.hasPointerCapture(event.pointerId)) {
							node.setPointerCapture(event.pointerId)
							node.dataset.dragging = ""
						}

						if (travelled > dragThreshold) write(dragBy(view, { dx, dy }, image))
						samples.push({ ...current, t: event.timeStamp })

						if (samples.length > 6) samples.shift()
					} else if (pointers.size === 2) {
						const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1]

						if (other === undefined) return

						const before = Math.hypot(previous.x - other.x, previous.y - other.y)
						const after = Math.hypot(current.x - other.x, current.y - other.y)
						const mid = { x: (current.x + other.x) / 2, y: (current.y + other.y) / 2 }
						const previousMid = { x: (previous.x + other.x) / 2, y: (previous.y + other.y) / 2 }
						travelled = Number.POSITIVE_INFINITY

						const zoomed =
							before > 0
								? zoomAround(
										view,
										view.zoom + Math.log2(after / before),
										offsetOf(mid.x, mid.y),
										image,
									)
								: view

						write(dragBy(zoomed, { dx: mid.x - previousMid.x, dy: mid.y - previousMid.y }, image))
					}

					pointers.set(event.pointerId, current)
				}

				const onPointerUp = (event: PointerEvent) => {
					if (!pointers.delete(event.pointerId)) return

					if (pointers.size > 0) {
						samples = []

						return
					}

					delete node.dataset.dragging
					swallowClick = travelled > dragThreshold
					const first = samples[0]
					const last = samples.at(-1)

					const fling =
						swallowClick &&
						event.type === "pointerup" &&
						!reducedMotion.matches &&
						first !== undefined &&
						last !== undefined &&
						last.t > first.t &&
						event.timeStamp - last.t < FLING_WINDOW_MS
							? {
									vx: (last.x - first.x) / (last.t - first.t),
									vy: (last.y - first.y) / (last.t - first.t),
								}
							: null

					if (fling !== null && Math.hypot(fling.vx, fling.vy) > MIN_GLIDE_PX_PER_MS)
						glide(fling.vx, fling.vy)
					else settle()
				}

				const swallowClickAfterDrag = (event: MouseEvent) => {
					// A click from Enter or Space has no pointer behind it.
					if (!swallowClick || event.detail === 0) return
					swallowClick = false
					event.stopPropagation()
					event.preventDefault()
				}

				const onWheel = (event: WheelEvent) => {
					event.preventDefault()
					stop()
					// Trackpad pinches arrive as wheel events with `ctrlKey` set.
					const rate = event.ctrlKey ? 0.01 : 0.002
					write(
						zoomAround(
							view,
							view.zoom - wheelPixels(event) * rate,
							offsetOf(event.clientX, event.clientY),
							image,
						),
					)
					wheelTimer = setTimeout(settle, WHEEL_SETTLE_MS)
				}

				const onDoubleClick = (event: MouseEvent) => {
					if (event.target instanceof Element && event.target.closest("button") !== null) return
					animateTo(
						zoomToNextWholeLevel(
							goal ?? view,
							event.shiftKey ? -1 : 1,
							offsetOf(event.clientX, event.clientY),
							image,
						),
					)
				}

				const onKeyDown = (event: KeyboardEvent) => {
					if (event.target !== node || event.ctrlKey || event.metaKey || event.altKey) return
					const from = goal ?? view

					const drag = (dx: number, dy: number) => animateTo(dragBy(from, { dx, dy }, image))

					const zoom = (direction: 1 | -1) =>
						animateTo(zoomToNextWholeLevel(from, direction, { dx: 0, dy: 0 }, image))

					const actions = new Map([
						["ArrowLeft", () => drag(PAN_STEP_PX, 0)],
						["ArrowRight", () => drag(-PAN_STEP_PX, 0)],
						["ArrowUp", () => drag(0, PAN_STEP_PX)],
						["ArrowDown", () => drag(0, -PAN_STEP_PX)],
						["+", () => zoom(1)],
						["=", () => zoom(1)],
						["-", () => zoom(-1)],
						["0", () => animateTo(centered(image))],
					])

					const action = actions.get(event.key)

					if (action === undefined) return
					event.preventDefault()
					action()
				}

				// Keeps a marker reached with Tab clear of the edges and the controls over them.
				const revealFocused = (event: FocusEvent) => {
					if (!(event.target instanceof Element) || event.target === node) return
					const box = node.getBoundingClientRect()
					const rect = event.target.getBoundingClientRect()
					const x = rect.left + rect.width / 2
					const y = rect.top + rect.height / 2

					const inside =
						x > box.left + REVEAL_MARGIN_PX &&
						x < box.right - REVEAL_MARGIN_PX &&
						y > box.top + REVEAL_MARGIN_PX &&
						y < box.bottom - REVEAL_MARGIN_PX

					if (inside) return
					const { dx, dy } = offsetOf(x, y)
					animateTo(dragBy(view, { dx: -dx, dy: -dy }, image))
				}

				// WebKit doesn't focus a tapped button. It focuses the viewport, which
				// a popover opened from a marker counts as focus leaving it.
				const focusPressedButton = (event: MouseEvent) => {
					const button = event.target instanceof Element ? event.target.closest("button") : null

					if (button === null || !node.contains(button)) return
					event.preventDefault()
					button.focus({ preventScroll: true })
				}

				yield* Effect.acquireRelease(
					Effect.sync(() => {
						resizes.observe(node)
						node.addEventListener("mousedown", focusPressedButton)
						node.addEventListener("pointerdown", onPointerDown)
						node.addEventListener("pointermove", onPointerMove)
						node.addEventListener("pointerup", onPointerUp)
						node.addEventListener("pointercancel", onPointerUp)
						node.addEventListener("click", swallowClickAfterDrag, true)
						node.addEventListener("wheel", onWheel, { passive: false })
						node.addEventListener("dblclick", onDoubleClick)
						node.addEventListener("keydown", onKeyDown)
						node.addEventListener("focusin", revealFocused)
					}),
					() =>
						Effect.sync(() => {
							stop()
							clearTimeout(restTimer)
							resizes.disconnect()
							node.removeEventListener("mousedown", focusPressedButton)
							node.removeEventListener("pointerdown", onPointerDown)
							node.removeEventListener("pointermove", onPointerMove)
							node.removeEventListener("pointerup", onPointerUp)
							node.removeEventListener("pointercancel", onPointerUp)
							node.removeEventListener("click", swallowClickAfterDrag, true)
							node.removeEventListener("wheel", onWheel)
							node.removeEventListener("dblclick", onDoubleClick)
							node.removeEventListener("keydown", onKeyDown)
							node.removeEventListener("focusin", revealFocused)
						}),
				)

				yield* Stream.runForEach(changes, args =>
					Effect.sync(() => {
						image = { width: args.width, height: args.height }
						markersScale = Number.NaN

						reported = args.view

						if (!sameView(args.view, goal ?? view)) animateTo(args.view)
					}),
				).pipe(Effect.forkScoped)
			}),
		),
)
