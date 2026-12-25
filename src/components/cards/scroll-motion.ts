/** About reading pace for `text-sm`: one 20px line every ~1.4s. */
const SCROLL_PX_PER_SECOND = 14

const MIN_SCROLL_MS = 1200

const END_HOLD_MS = 1800

const START_HOLD_MS = 1400

const FADE_MS = 220

export const RETURN_MS = 240

/** How far the top and bottom edges fade while the text moves, so lines slide in and out instead of being cut. */
const EDGE_FADE_PX = 6

/** Time for the edge fades to come in as the scroll starts and go out before it stops. */
const EDGE_RAMP_MS = 250

export interface Pose {
	readonly y: number
	readonly opacity: number
	readonly edgeFade: number
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t

const easeOut = (t: number, power: number) => 1 - (1 - t) ** power

export const restingAt = (y: number): Pose => ({ y, opacity: 1, edgeFade: 0 })

/** Scroll down, rest on the last lines, fade out, jump to the top, fade in, rest, repeat. */
export const loopPose = (elapsed: number, top: number, bottom: number): Pose => {
	const scrollMs = Math.max(MIN_SCROLL_MS, (Math.abs(bottom - top) / SCROLL_PX_PER_SECOND) * 1000)
	const fadeOutAt = scrollMs + END_HOLD_MS
	const fadeInAt = fadeOutAt + FADE_MS
	const restAt = fadeInAt + FADE_MS
	const ms = elapsed % (restAt + START_HOLD_MS)

	if (ms < scrollMs) {
		const ramp = Math.min(EDGE_RAMP_MS, scrollMs / 4)

		return {
			y: mix(top, bottom, ms / scrollMs),
			opacity: 1,
			edgeFade: EDGE_FADE_PX * Math.min(1, ms / ramp, (scrollMs - ms) / ramp),
		}
	}

	if (ms < fadeOutAt) return restingAt(bottom)

	if (ms < fadeInAt)
		return { ...restingAt(bottom), opacity: 1 - easeOut((ms - fadeOutAt) / FADE_MS, 2) }

	if (ms < restAt) return { ...restingAt(top), opacity: easeOut((ms - fadeInAt) / FADE_MS, 2) }

	return restingAt(top)
}

export const returnPose = (elapsed: number, from: Pose, top: number): Pose => {
	const t = easeOut(elapsed / RETURN_MS, 5)

	return {
		y: mix(from.y, top, t),
		opacity: mix(from.opacity, 1, t),
		edgeFade: mix(from.edgeFade, 0, t),
	}
}
