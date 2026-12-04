import { describe, expect, test } from "vite-plus/test"
import {
	MAX_ZOOM,
	MIN_ZOOM,
	centered,
	dragBy,
	scaleOf,
	zoomAround,
	zoomToNextWholeLevel,
	type MapView,
	type OffsetFromCenter,
} from "../../effect-ui/src/map/view"

interface ImagePoint {
	readonly x: number
	readonly y: number
}

const image = { width: 2000, height: 1000 }

const offsetOf = (view: MapView, point: ImagePoint): OffsetFromCenter => ({
	dx: (point.x - view.centerX) * scaleOf(view.zoom),
	dy: (point.y - view.centerY) * scaleOf(view.zoom),
})

const imagePointAt = (view: MapView, { dx, dy }: OffsetFromCenter): ImagePoint => ({
	x: view.centerX + dx / scaleOf(view.zoom),
	y: view.centerY + dy / scaleOf(view.zoom),
})

describe("dragBy", () => {
	test("moves the image with the drag at any zoom", () => {
		const view = { centerX: 1000, centerY: 500, zoom: 1 }
		const point = { x: 1100, y: 550 }
		const before = offsetOf(view, point)
		const after = offsetOf(dragBy(view, { dx: 30, dy: -20 }, image), point)

		expect(after.dx - before.dx).toBeCloseTo(30)
		expect(after.dy - before.dy).toBeCloseTo(-20)
	})

	test("stops at the image edge", () => {
		const view = dragBy(centered(image), { dx: 10_000, dy: 10_000 }, image)

		expect(view).toMatchObject({ centerX: 0, centerY: 0 })
	})
})

describe("zoomAround", () => {
	test("keeps the image point under the anchor in place", () => {
		const view = { centerX: 900, centerY: 400, zoom: 0.3 }
		const anchor = { dx: 120, dy: -80 }
		const point = imagePointAt(view, anchor)
		const after = offsetOf(zoomAround(view, 1.7, anchor, image), point)

		expect(after.dx).toBeCloseTo(anchor.dx)
		expect(after.dy).toBeCloseTo(anchor.dy)
	})

	test("keeps the zoom in range", () => {
		expect(zoomAround(centered(image), 99, { dx: 0, dy: 0 }, image).zoom).toBe(MAX_ZOOM)
		expect(zoomAround(centered(image), -99, { dx: 0, dy: 0 }, image).zoom).toBe(MIN_ZOOM)
	})
})

describe("zoomToNextWholeLevel", () => {
	const center = { dx: 0, dy: 0 }

	test("goes to the next whole level from a fractional zoom", () => {
		expect(zoomToNextWholeLevel(centered(image, 0.5), 1, center, image).zoom).toBe(1)
		expect(zoomToNextWholeLevel(centered(image, 0.5), -1, center, image).zoom).toBe(0)
	})

	test("goes one level from a whole zoom", () => {
		expect(zoomToNextWholeLevel(centered(image, 1), 1, center, image).zoom).toBe(2)
		expect(zoomToNextWholeLevel(centered(image, 1), -1, center, image).zoom).toBe(0)
	})
})
