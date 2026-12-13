import {
	Array as Arr,
	Data,
	Effect,
	Number as Num,
	Option,
	Queue,
	Schema,
	Stream,
	String as Str,
} from "effect"
import { Mount } from "effect/ui"
import { HtmlSubscription } from "effect/ui/html"
import { sharpenerFor } from "@/map/sharpen"
import { LayerTiles, tileSetOf } from "@/map/tiles"
import {
	Box,
	MapView,
	PAN_STEP_PX,
	clampView,
	dragBy,
	fitBox,
	fitted,
	frameOf,
	interpolate,
	layerTranslate,
	pinScaleAt,
	sameView,
	scaleOf,
	zoomAround,
	zoomToNextWholeLevel,
	type Frame,
	type MapView as View,
	type OffsetFromCenter,
} from "@/map/view"

const MOUSE_DRAG_THRESHOLD_PX = 4

const TOUCH_DRAG_THRESHOLD_PX = 10

const ANIMATION_MS = 250

// A wheel's zoom covers about two thirds of the way left in this time. A turn mid-glide moves the
// end, so a fast spin is one movement.
const WHEEL_GLIDE_MS = 60

/** How close, in zoom levels, a wheel's zoom ends its glide. */
const WHEEL_REST = 1e-3

// How long the map stays still before it counts as at rest. Tiles load then, and a wheel
// zoom, which has no end event, reports its view.
const REST = "150 millis"

// A zoom places the layers to this fraction of a pixel, so nothing on them jumps between frames.
const EXACT = 0.001

// How far a zoom stretches the picture before it's drawn again, so a long one stays readable.
const MAX_STRETCH = 2

const MIN_GLIDE_PX_PER_MS = 0.15

const GLIDE_DECAY_PER_MS = 0.995

// A release this long after the last move is a stop, not a fling.
const FLING_WINDOW_MS = 80

// A fling's speed is measured over the moves this recent, so a hold before a flick doesn't slow it.
const FLING_SAMPLE_MS = 100

// Caps a frame's step, so a frame after a stall doesn't jump.
const MAX_FRAME_MS = 50

/** About half a marker popup's height, in pixels. */
const POPUP_LIFT = 130

// Two taps this close in time and place zoom in. iOS sends no `dblclick` where the page can't zoom.
const DOUBLE_TAP_MS = 300

const DOUBLE_TAP_PX = 40

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

const CENTER = { dx: 0, dy: 0 }

// Pixels per wheel delta, by `deltaMode`: pixels, lines, pages.
const WHEEL_UNIT_PX = [1, 16, 400]

const pan = (dx: number, dy: number) => (from: View, frame: Frame) =>
	dragBy(from, { dx, dy }, frame)

const zoom = (direction: 1 | -1) => (from: View, frame: Frame) =>
	zoomToNextWholeLevel(from, direction, CENTER, frame)

/**
 * The view each control's `data-map-action` moves to from where the map is or is heading.
 * The map runs them itself, so they always start from the view on screen.
 */
const ACTIONS = new Map<string, (from: View, frame: Frame) => View>([
	["pan-left", pan(PAN_STEP_PX, 0)],
	["pan-right", pan(-PAN_STEP_PX, 0)],
	["pan-up", pan(0, PAN_STEP_PX)],
	["pan-down", pan(0, -PAN_STEP_PX)],
	["zoom-in", zoom(1)],
	["zoom-out", zoom(-1)],
	["reset", (_, frame) => fitted(frame)],
])

/** The action each key runs on the focused map. */
const KEYS = new Map([
	["ArrowLeft", "pan-left"],
	["ArrowRight", "pan-right"],
	["ArrowUp", "pan-up"],
	["ArrowDown", "pan-down"],
	["+", "zoom-in"],
	["=", "zoom-in"],
	["-", "zoom-out"],
	["0", "reset"],
])

/** The marker popup, which the page draws after the map. */
export const POPUP_ID = "map-marker-popup"

/**
 * What the map tells the page. `LeftPopup` is keyboard focus leaving the open popup, which
 * closes it.
 */
export type MapEvent = Data.TaggedEnum<{
	/** `minZoom` fits the whole map on the screen, so it changes with the screen's size. */
	Settled: { readonly view: View; readonly minZoom: number }
	LeftPopup: {}
}>

export const MapEvent = Data.taggedEnum<MapEvent>()

interface Sample {
	readonly x: number
	readonly y: number
	readonly t: number
}

const easeOut = (t: number) => 1 - (1 - t) ** 3

/**
 * A search result for the map to show. An area fits its box. A marker, at `at` in image
 * pixels, is centered at no less than the zoom that fits its area. `seq` tells one pick from the
 * next, so picking the same result twice shows it twice.
 */
export const Reveal = Schema.Struct({
	seq: Schema.Int,
	box: Box,
	at: Schema.NullOr(Schema.Struct({ x: Schema.Finite, y: Schema.Finite })),
})

export type Reveal = typeof Reveal.Type

export const DriveMap = Mount.makeStream(
	"DriveMap",
	{
		args: {
			/** Null for the whole map fitted, the view the server draws. */
			view: Schema.NullOr(MapView),
			tiles: LayerTiles,
			/** The id of the marker whose popup is open. The map centers it when it opens. */
			openPlace: Schema.NullOr(Schema.String),
			/** The last search result picked, which the map moves to when it changes. */
			reveal: Schema.NullOr(Reveal),
			/** Whether the controls, keys, clusters and wheel animate to their view. */
			animateZoom: Schema.Boolean,
			/** Whether the map glides to a marker that opens or takes focus. */
			animateFlyTo: Schema.Boolean,
		},
	},
	(node: HTMLElement, initial, changes) =>
		Stream.callback<MapEvent>(
			Effect.fnUntraced(function* (queue) {
				const media = yield* HtmlSubscription.MediaQueries
				const frames = yield* HtmlSubscription.AnimationFrames
				const reducedMotion = () => media.matches(REDUCED_MOTION) === true
				const stage = node.querySelector<HTMLElement>(":scope > [data-slot=map-stage]")
				const markers = node.querySelector<HTMLElement>(":scope > [data-slot=map-markers]")
				const tiles = stage?.querySelector<HTMLElement>(":scope > [data-slot=map-tiles]") ?? null

				if (stage === null || markers === null || tiles === null)
					return yield* Effect.die(new Error("DriveMap needs the map's stage, tiles and markers"))

				const image = tileSetOf(initial.tiles)
				const maxZoom = image.maxLevel
				let viewport = { width: node.clientWidth, height: node.clientHeight }
				let frame = frameOf(image, viewport, maxZoom)
				let view = clampView(initial.view ?? fitted(frame), frame)
				// What the page last heard, from a settle or from its args. Null until it hears a zoom range.
				let reported: { readonly view: View; readonly minZoom: number } | null = null
				// Where the running animation ends, so a key pressed mid-animation steps from there.
				let goal: View | null = null
				// Stops the running animation or glide, null when nothing animates.
				let cancelFrames: (() => void) | null = null
				// Where the wheel is zooming to, and the point that stays put. Null when it isn't.
				let wheel: { readonly zoom: number; readonly anchor: OffsetFromCenter } | null = null
				// True while `focusPressedButton` focuses a pressed marker, which is already in view.
				let pointerFocus = false
				let openPlace = initial.openPlace
				let animate = { zoom: initial.animateZoom, flyTo: initial.animateFlyTo }
				// The marker to focus once an expanded cluster has split, or null.
				let focusAfterSplit: string | null = null
				// True from the first step of a zoom until the map rests.
				let zooming = false
				// The scale the stage is laid out at.
				let laidOut = Number.NaN
				// What `map.css` places the markers for.
				let restScale = Number.NaN
				let restStep = Number.NaN
				const pointers = new Map<number, { x: number; y: number }>()
				const sharpen = yield* sharpenerFor(tiles, initial.tiles)
				// One item per write. Debounced, it marks the map at rest.
				const moves = yield* Queue.sliding<void>(1)

				const resizes = new ResizeObserver(() => {
					// A map showing all of itself keeps doing so, as when a phone turns.
					const whole = view.zoom <= frame.minZoom + 1e-6
					viewport = { width: node.clientWidth, height: node.clientHeight }
					frame = frameOf(image, viewport, maxZoom)
					const next = whole ? fitted(frame) : clampView(view, frame)

					if (sameView(next, view)) sharpen(view, viewport, false)
					else place(next)

					if (cancelFrames === null && pointers.size === 0) settle()
				})

				// Each marker by itself, as a variable they inherit restyles all of them and their icons.
				const placePins = (scale: number) => {
					const pinScale = String(pinScaleAt(scale))

					for (const pin of markers.querySelectorAll<HTMLElement>(":scope > [data-slot=map-pin]")) {
						const { kind } = pin.dataset
						const x = Number(pin.style.getPropertyValue("--x")) * frame.width * scale
						const y = Number(pin.style.getPropertyValue("--y")) * frame.height * scale
						pin.style.transform = `translate(${x}px, ${y}px) scale(${kind === "marker" ? pinScale : 1}) translate(-50%, -50%)`

						// A group's number keeps its size, so its circle resizes around it.
						if (kind === "group") pin.style.setProperty("--pin-scale", pinScale)
					}
				}

				/** Hands the markers back to `map.css`, which puts them on whole pixels. */
				const restPins = (scale: number) => {
					markers.style.setProperty("--map-scale", String(scale))
					markers.style.setProperty("--pin-scale", String(pinScaleAt(scale)))

					for (const pin of markers.querySelectorAll<HTMLElement>(":scope > [data-slot=map-pin]")) {
						pin.style.removeProperty("transform")
						pin.style.removeProperty("--pin-scale")
					}
				}

				/** Moves the layers to the view. A pan moves them by whole screen pixels, a zoom freely. */
				const draw = () => {
					const scale = scaleOf(view.zoom)
					const step = zooming ? EXACT : 1 / (node.ownerDocument.defaultView?.devicePixelRatio ?? 1)
					const stretch = scale / laidOut
					const translate = layerTranslate(view, step)

					if (!zooming || stretch > MAX_STRETCH || stretch < 1 / MAX_STRETCH) {
						laidOut = scale
						stage.style.width = `${frame.width * scale}px`
						stage.style.height = `${frame.height * scale}px`
					}

					stage.style.transform = `${translate} scale(${scale / laidOut})`
					markers.style.transform = translate

					if (zooming) placePins(scale)
					else if (scale !== restScale || step !== restStep) {
						restScale = scale
						restStep = step
						markers.style.setProperty("--step", String(step))
						restPins(scale)
					}
				}

				/** Ends a zoom, before the page hears its view and draws other markers for it. */
				const land = () => {
					if (!zooming) return
					zooming = false
					draw()
				}

				const place = (next: View) => {
					const zoomed = next.zoom !== view.zoom
					view = next
					sharpen(view, viewport, zooming && zoomed)
					draw()

					// The open popup follows its marker by scroll events, and a moved map sends none.
					if (openPlace !== null) node.dispatchEvent(new Event("scroll"))
				}

				const write = (next: View) => {
					// A wheel past the zoom limit or a drag against an edge changes nothing to redraw.
					// Exact, since an animation's last frames move less than `sameView` notices.
					if (
						next.centerX === view.centerX &&
						next.centerY === view.centerY &&
						next.zoom === view.zoom
					)
						return
					zooming ||= next.zoom !== view.zoom
					place(next)
					node.dataset.moving = ""
					Queue.offerUnsafe(moves, undefined)
				}

				place(view)

				// Tells the page the view, once per change. Safe to call after any gesture ends,
				// including one cut short.
				const settle = () => {
					land()
					const { minZoom } = frame

					if (reported !== null && sameView(view, reported.view) && minZoom === reported.minZoom)
						return
					reported = { view, minZoom }
					Queue.offerUnsafe(queue, MapEvent.Settled({ view, minZoom }))
				}

				// Gives the page the zoom range, and a view in numbers for the server's fitted one.
				settle()

				const focusPopup = () =>
					node.ownerDocument
						.getElementById(POPUP_ID)
						?.querySelector<HTMLElement>("button")
						?.focus({ preventScroll: true })

				// The popup hides while its marker is off screen, which a marker can be for a moment
				// as the map flies to it, and focus inside falls to the page. Once the map stops, it
				// goes back.
				let refocus = false

				const rest = () => {
					delete node.dataset.moving
					sharpen(view, viewport, false)
					land()

					if (pointers.size === 0 && cancelFrames === null) settle()
					const fell = node.ownerDocument.activeElement === node.ownerDocument.body

					if (refocus && fell) focusPopup()

					refocus = false
				}

				const stop = () => {
					cancelFrames?.()
					cancelFrames = null
					goal = null
					wheel = null
				}

				/** Runs `step` once a frame with the time since the last one, until it returns false. */
				const everyFrame = (step: (dt: number) => boolean) => {
					let last = frames.now()

					cancelFrames = frames.listen(now => {
						const dt = Num.clamp(now - last, { minimum: 0, maximum: MAX_FRAME_MS })
						last = now

						// A frame stamped before `now()` was read has nothing to step.
						if (dt === 0 || step(dt)) return
						stop()
						settle()
					})
				}

				const animateTo = (target: View, kind: "zoom" | "flyTo") => {
					stop()

					if (sameView(target, view) || reducedMotion() || !animate[kind]) {
						if (!sameView(target, view)) write(target)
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

						return t < 1
					})
				}

				const glide = (vx: number, vy: number) =>
					everyFrame(dt => {
						const decay = GLIDE_DECAY_PER_MS ** dt
						vx *= decay
						vy *= decay
						const next = dragBy(view, { dx: vx * dt, dy: vy * dt }, frame)
						// At the edge of the image the view stops changing before the speed runs out.
						const moving = !sameView(next, view)
						write(next)

						return moving && Math.hypot(vx, vy) > 0.02
					})

				const offsetOf = (
					clientX: number,
					clientY: number,
					box = node.getBoundingClientRect(),
				): OffsetFromCenter => ({
					dx: clientX - (box.left + box.width / 2),
					dy: clientY - (box.top + box.height / 2),
				})

				let travelled = 0
				let touched = false
				// Where the map was at the last press. Measuring on each move would restyle the markers twice
				// a frame in a pinch.
				let touchedBox = node.getBoundingClientRect()
				let dragThreshold = MOUSE_DRAG_THRESHOLD_PX
				let samples: Array<Sample> = []
				// The click that ends a drag, which must not reach the marker under the pointer.
				let swallowClick = false

				/** The speed to glide at after a release, or null when the release was a stop. */
				const flingOf = (event: PointerEvent) => {
					const first = samples[0]
					const last = samples.at(-1)

					if (
						event.type !== "pointerup" ||
						reducedMotion() ||
						first === undefined ||
						last === undefined ||
						last.t <= first.t ||
						event.timeStamp - last.t >= FLING_WINDOW_MS
					)
						return null
					const dt = last.t - first.t

					return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt }
				}

				const onPointerDown = (event: PointerEvent) => {
					if (event.pointerType === "mouse" && event.button !== 0) return
					stop()
					swallowClick = false
					touched = event.pointerType === "touch"
					touchedBox = node.getBoundingClientRect()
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

					// A mouse released where the map can't see it, such as outside the window.
					if (event.pointerType === "mouse" && event.buttons === 0) return onPointerUp(event)
					const current = { x: event.clientX, y: event.clientY }

					if (pointers.size === 1) {
						const dx = current.x - previous.x
						const dy = current.y - previous.y
						travelled += Math.hypot(dx, dy)

						if (travelled > dragThreshold) {
							// Capture only once it's a drag, so a tap still clicks the marker under it.
							if (!node.hasPointerCapture(event.pointerId)) {
								node.setPointerCapture(event.pointerId)
								node.dataset.dragging = ""
							}

							write(dragBy(view, { dx, dy }, frame))
						}

						samples = [
							...Arr.filter(samples, sample => event.timeStamp - sample.t <= FLING_SAMPLE_MS),
							{ ...current, t: event.timeStamp },
						]
					} else if (pointers.size === 2) {
						const other = Option.getOrUndefined(
							Arr.findFirst(pointers, ([id]) => id !== event.pointerId),
						)?.[1]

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
										offsetOf(mid.x, mid.y, touchedBox),
										frame,
									)
								: view

						write(dragBy(zoomed, { dx: mid.x - previousMid.x, dy: mid.y - previousMid.y }, frame))
					}

					pointers.set(event.pointerId, current)
				}

				let lastTap: Sample | null = null

				const zoomIn = (clientX: number, clientY: number, direction: 1 | -1) =>
					animateTo(
						zoomToNextWholeLevel(goal ?? view, direction, offsetOf(clientX, clientY), frame),
						"zoom",
					)

				const isOnButton = (event: Event) =>
					event.target instanceof Element && event.target.closest("button") !== null

				/** True when the tap that just ended is the second of a double tap, which zooms in. */
				const doubleTapped = (event: PointerEvent) => {
					if (event.type !== "pointerup" || event.pointerType !== "touch") return false
					const tap = { x: event.clientX, y: event.clientY, t: event.timeStamp }
					const first = travelled > dragThreshold || isOnButton(event) ? null : lastTap

					lastTap = travelled > dragThreshold || isOnButton(event) ? null : tap

					if (
						first === null ||
						tap.t - first.t > DOUBLE_TAP_MS ||
						Math.hypot(tap.x - first.x, tap.y - first.y) > DOUBLE_TAP_PX
					)
						return false
					lastTap = null
					zoomIn(tap.x, tap.y, 1)

					return true
				}

				const onPointerUp = (event: PointerEvent) => {
					if (!pointers.delete(event.pointerId)) return

					if (pointers.size > 0) {
						samples = []

						return
					}

					delete node.dataset.dragging
					swallowClick = travelled > dragThreshold

					if (doubleTapped(event)) return
					const fling = swallowClick ? flingOf(event) : null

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
					const from = wheel
					const anchor = offsetOf(event.clientX, event.clientY)
					// Trackpad pinches arrive as wheel events with `ctrlKey` set.
					const rate = event.ctrlKey ? 0.01 : 0.002
					const change = -event.deltaY * (WHEEL_UNIT_PX[event.deltaMode] ?? 1) * rate

					// A pinch already moves in small steps, and must keep up with the fingers.
					if (event.ctrlKey || reducedMotion() || !animate.zoom) {
						stop()
						write(zoomAround(view, view.zoom + change, anchor, frame))

						return
					}

					const end = zoomAround(view, (from?.zoom ?? view.zoom) + change, anchor, frame)

					if (from === null) stop()
					goal = end
					wheel = { zoom: end.zoom, anchor }

					if (from === null)
						everyFrame(dt => {
							if (wheel === null) return false
							const left = wheel.zoom - view.zoom
							const isOver = Math.abs(left) < WHEEL_REST
							const step = isOver ? left : left * (1 - Math.exp(-dt / WHEEL_GLIDE_MS))

							write(zoomAround(view, view.zoom + step, wheel.anchor, frame))

							return !isOver
						})
				}

				const onDoubleClick = (event: MouseEvent) => {
					// Some browsers also send one for a double tap, which has zoomed already.
					if (isOnButton(event) || touched) return
					zoomIn(event.clientX, event.clientY, event.shiftKey ? -1 : 1)
				}

				// A marker keeps the keys too. Closing its popup hands focus back to it.
				const onKeyDown = (event: KeyboardEvent) => {
					if (
						!(event.target instanceof Node) ||
						!node.contains(event.target) ||
						event.ctrlKey ||
						event.metaKey ||
						event.altKey
					)
						return
					const action = ACTIONS.get(KEYS.get(event.key) ?? "")

					if (action === undefined) return
					event.preventDefault()
					animateTo(action(goal ?? view, frame), "zoom")
				}

				// A popup opens above its marker, so an opened marker rests below the middle, where its
				// popup fits on the screen.
				const popupLift = () =>
					Num.clamp(viewport.height / 2 - 24, { minimum: 0, maximum: POPUP_LIFT })

				const lifted = (target: View): View =>
					clampView(
						{ ...target, centerY: target.centerY - popupLift() / scaleOf(target.zoom) },
						frame,
					)

				// The marker's offset is measured on the view on screen. A zoom still running keeps
				// its target zoom.
				const centerOn = (element: Element, hasPopup: boolean) => {
					const rect = element.getBoundingClientRect()
					const { dx, dy } = offsetOf(rect.left + rect.width / 2, rect.top + rect.height / 2)

					const target = clampView(
						{ ...dragBy(view, { dx: -dx, dy: -dy }, frame), zoom: (goal ?? view).zoom },
						frame,
					)

					animateTo(hasPopup ? lifted(target) : target, "flyTo")
				}

				// Keeps a marker reached with the keyboard in view and on top of whatever covers the
				// map, such as the controls or the popup. Moving to another marker leaves the popup.
				const revealFocused = (event: FocusEvent) => {
					if (pointerFocus || !(event.target instanceof Element) || event.target === node) return

					if (openPlace !== null && event.target.id !== openPlace)
						Queue.offerUnsafe(queue, MapEvent.LeftPopup())
					const box = node.getBoundingClientRect()
					const rect = event.target.getBoundingClientRect()

					const top = node.ownerDocument.elementFromPoint(
						rect.left + rect.width / 2,
						rect.top + rect.height / 2,
					)

					const shown =
						rect.left >= box.left &&
						rect.right <= box.right &&
						rect.top >= box.top &&
						rect.bottom <= box.bottom &&
						top !== null &&
						event.target.contains(top)

					if (!shown) centerOn(event.target, false)
				}

				const reveal = ({ box, at }: Reveal) => {
					const area = fitBox(box, viewport, frame)

					if (at === null) return animateTo(area, "zoom")
					const zoom = Math.max((goal ?? view).zoom, area.zoom)

					animateTo(lifted({ centerX: at.x, centerY: at.y, zoom }), "flyTo")
				}

				// A cluster zooms to the box around its markers, then hands focus to the first one.
				const expand = (cluster: Element) => {
					const [minX, minY = minX, maxX = minX, maxY = minY] = Arr.map(
						Str.split(",")(cluster.getAttribute("data-map-box") ?? ""),
						Number,
					)

					focusAfterSplit =
						cluster.contains(node.ownerDocument.activeElement) ||
						cluster === node.ownerDocument.activeElement
							? cluster.getAttribute("data-map-focus")
							: null
					animateTo(fitBox({ minX, minY, maxX, maxY }, viewport, frame), "zoom")
				}

				// The zoom and pan controls sit beside the map, outside this node.
				const onControl = (event: MouseEvent) => {
					const control =
						event.target instanceof Element ? event.target.closest("[data-map-action]") : null

					const name = control?.getAttribute("data-map-action") ?? ""

					if (control === null || control.getAttribute("aria-disabled") === "true") return

					if (name === "fit") return expand(control)
					const action = ACTIONS.get(name)

					if (action !== undefined) animateTo(action(goal ?? view, frame), "zoom")
				}

				// The page renders the split cluster after the map settles, which removes the focused
				// button. Its first marker, or the smaller cluster that holds it, takes the focus.
				const splits = new MutationObserver(() => {
					if (focusAfterSplit === null) return

					const active = node.ownerDocument.activeElement

					if (active !== null && active !== node.ownerDocument.body && active.isConnected) return

					const next =
						node.ownerDocument.getElementById(focusAfterSplit) ??
						node.ownerDocument.getElementById(`cluster-${focusAfterSplit}`)

					focusAfterSplit = null
					next?.focus({ preventScroll: true })
				})

				// The popup comes last in the page, so Tab out of it would skip to the end and
				// Shift+Tab to the last marker. Either closes it, which returns focus to its marker.
				const leavePopupByTab = (event: KeyboardEvent) => {
					const popup = node.ownerDocument.getElementById(POPUP_ID)

					if (
						event.key !== "Tab" ||
						openPlace === null ||
						!(event.target instanceof Node) ||
						popup?.contains(event.target) !== true
					)
						return
					event.preventDefault()
					Queue.offerUnsafe(queue, MapEvent.LeftPopup())
				}

				// WebKit doesn't focus a tapped button. It focuses the viewport, which
				// a popover opened from a marker counts as focus leaving it.
				const focusPressedButton = (event: MouseEvent) => {
					const button = event.target instanceof Element ? event.target.closest("button") : null

					if (button === null || !node.contains(button)) return
					event.preventDefault()
					pointerFocus = true
					button.focus({ preventScroll: true })
					pointerFocus = false
				}

				// Aborted when the mount's scope closes, which removes every listener.
				const signal = yield* Effect.abortSignal
				resizes.observe(node)
				splits.observe(markers, { childList: true })
				node.addEventListener("mousedown", focusPressedButton, { signal })
				node.addEventListener("pointerdown", onPointerDown, { signal })
				node.addEventListener("pointermove", onPointerMove, { signal })
				// A release can land outside the map, such as on a control.
				node.ownerDocument.addEventListener("pointerup", onPointerUp, { signal })
				node.ownerDocument.addEventListener("pointercancel", onPointerUp, { signal })
				node.addEventListener("click", swallowClickAfterDrag, { capture: true, signal })
				node.addEventListener("wheel", onWheel, { passive: false, signal })
				node.addEventListener("dblclick", onDoubleClick, { signal })
				node.addEventListener("keydown", onKeyDown, { signal })
				node.addEventListener("focusin", revealFocused, { signal })
				node.ownerDocument.addEventListener("keydown", leavePopupByTab, { signal })

				;(node.parentElement ?? node).addEventListener("click", onControl, { signal })

				yield* Effect.addFinalizer(() =>
					Effect.sync(() => {
						stop()
						resizes.disconnect()
						splits.disconnect()
					}),
				)

				yield* Stream.fromQueue(moves).pipe(
					Stream.debounce(REST),
					Stream.runForEach(() => Effect.sync(rest)),
					Effect.forkScoped,
				)

				// The page passes back the views this map settles, so only a picked search result and
				// an opened popup are news.
				let revealed = initial.reveal?.seq ?? null

				yield* Stream.runForEach(changes, args =>
					Effect.sync(() => {
						animate = { zoom: args.animateZoom, flyTo: args.animateFlyTo }
						const picked = args.reveal !== null && args.reveal.seq !== revealed

						if (args.reveal !== null && picked) {
							revealed = args.reveal.seq
							reveal(args.reveal)
						}

						if (args.openPlace === openPlace) return
						const switched = openPlace !== null && args.openPlace !== null
						openPlace = args.openPlace
						const marker = openPlace === null ? null : node.ownerDocument.getElementById(openPlace)

						// A picked marker is already on its way.
						if (marker !== null && !picked) centerOn(marker, true)

						// The popup takes focus when it opens, but not when it switches markers. Moving it
						// there too lets a screen reader read the new marker.
						refocus = openPlace !== null

						if (switched) node.ownerDocument.defaultView?.requestAnimationFrame(focusPopup)
					}),
				).pipe(Effect.forkScoped)
			}),
		),
)
