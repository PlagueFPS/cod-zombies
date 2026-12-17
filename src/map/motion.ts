import { Array as Arr, Number as Num, String as Str } from "effect"
import {
	PAN_STEP_PX,
	clampView,
	dragBy,
	fitted,
	scaleOf,
	zoomToNextWholeLevel,
	type Box,
	type Frame,
	type MapView,
} from "@/map/view"

export const MOUSE_DRAG_THRESHOLD_PX = 4

export const TOUCH_DRAG_THRESHOLD_PX = 10

export const ANIMATION_MS = 250

// A wheel's zoom covers about two thirds of the way left in this time. A turn mid-glide moves the
// end, so a fast spin is one movement.
export const WHEEL_GLIDE_MS = 60

/** How close, in zoom levels, a wheel's zoom ends its glide. */
export const WHEEL_REST = 1e-3

// How long the map stays still before it counts as at rest. Tiles load then, and a wheel
// zoom, which has no end event, reports its view.
export const REST = "150 millis"

// A zoom places the layers to this fraction of a pixel, so nothing on them jumps between frames.
export const EXACT = 0.001

// How far a zoom stretches the picture before it's drawn again, so a long one stays readable.
export const MAX_STRETCH = 2

export const MIN_GLIDE_PX_PER_MS = 0.15

export const GLIDE_DECAY_PER_MS = 0.995

// A release this long after the last move is a stop, not a fling.
export const FLING_WINDOW_MS = 80

// A fling's speed is measured over the moves this recent, so a hold before a flick doesn't slow it.
export const FLING_SAMPLE_MS = 100

// Caps a frame's step, so a frame after a stall doesn't jump.
export const MAX_FRAME_MS = 50

/** About half a marker popup's height, in pixels. */
export const POPUP_LIFT = 130

// Two taps this close in time and place zoom in. iOS sends no `dblclick` where the page can't zoom.
export const DOUBLE_TAP_MS = 300

export const DOUBLE_TAP_PX = 40

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

const CENTER = { dx: 0, dy: 0 }

// Pixels per wheel delta, by `deltaMode`: pixels, lines, pages.
const WHEEL_UNIT_PX = [1, 16, 400]

const pan = (dx: number, dy: number) => (from: MapView, frame: Frame) =>
	dragBy(from, { dx, dy }, frame)

const zoom = (direction: 1 | -1) => (from: MapView, frame: Frame) =>
	zoomToNextWholeLevel(from, direction, CENTER, frame)

/**
 * The view each control's `data-map-action` moves to from where the map is or is heading.
 * The map runs them itself, so they always start from the view on screen.
 */
export const MAP_ACTIONS = new Map<string, (from: MapView, frame: Frame) => MapView>([
	["pan-left", pan(PAN_STEP_PX, 0)],
	["pan-right", pan(-PAN_STEP_PX, 0)],
	["pan-up", pan(0, PAN_STEP_PX)],
	["pan-down", pan(0, -PAN_STEP_PX)],
	["zoom-in", zoom(1)],
	["zoom-out", zoom(-1)],
	["reset", (_, frame) => fitted(frame)],
])

/** The action each key runs on the focused map. */
export const MAP_KEYS = new Map([
	["ArrowLeft", "pan-left"],
	["ArrowRight", "pan-right"],
	["ArrowUp", "pan-up"],
	["ArrowDown", "pan-down"],
	["+", "zoom-in"],
	["=", "zoom-in"],
	["-", "zoom-out"],
	["0", "reset"],
])

export interface PointerSample {
	readonly x: number
	readonly y: number
	readonly t: number
}

export const easeOut = (t: number) => 1 - (1 - t) ** 3

/** Computes the release velocity of a drag, or null when the pointer stopped before release. */
export const flingVelocity = (
	samples: ReadonlyArray<PointerSample>,
	releaseTime: number,
): { readonly vx: number; readonly vy: number } | null => {
	const first = samples[0]
	const last = samples.at(-1)

	if (
		first === undefined ||
		last === undefined ||
		last.t <= first.t ||
		releaseTime - last.t >= FLING_WINDOW_MS
	)
		return null

	const dt = last.t - first.t

	return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt }
}

/** Converts a wheel event's delta into a zoom-level delta. Trackpad pinches arrive with `ctrlKey`. */
export const wheelDeltaZoom = (deltaY: number, deltaMode: number, ctrlKey: boolean): number => {
	const rate = ctrlKey ? 0.01 : 0.002

	return -deltaY * (WHEEL_UNIT_PX[deltaMode] ?? 1) * rate
}

/** Whether a second tap lands close enough in time and space to count as a double tap. */
export const isWithinDoubleTap = (first: PointerSample, second: PointerSample): boolean =>
	second.t - first.t <= DOUBLE_TAP_MS &&
	Math.hypot(second.x - first.x, second.y - first.y) <= DOUBLE_TAP_PX

/** Lifts a target view so a marker rests below the middle, leaving room above it for its popup. */
export const liftForPopup = (target: MapView, viewportHeight: number, frame: Frame): MapView => {
	const lift = Num.clamp(viewportHeight / 2 - 24, { minimum: 0, maximum: POPUP_LIFT })

	return clampView({ ...target, centerY: target.centerY - lift / scaleOf(target.zoom) }, frame)
}

/** Parses a `minX,minY,maxX,maxY` `data-map-box` attribute into a box. */
export const parseBoxAttribute = (value: string): Box => {
	const [minX, minY = minX, maxX = minX, maxY = minY] = Arr.map(Str.split(",")(value), Number)

	return { minX, minY, maxX, maxY }
}
