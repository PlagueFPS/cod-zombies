import { describe, expect, test } from "vite-plus/test"
import {
	centered,
	dragBy,
	fitted,
	frameOf,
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

const image = { width: 2000, height: 1000, minZoom: -2, maxZoom: 3 }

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
		const view = dragBy(centered(image, 0), { dx: 10_000, dy: 10_000 }, image)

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

	test("keeps the zoom in the frame's range", () => {
		expect(zoomAround(centered(image, 0), 99, { dx: 0, dy: 0 }, image).zoom).toBe(3)
		expect(zoomAround(centered(image, 0), -99, { dx: 0, dy: 0 }, image).zoom).toBe(-2)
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

describe("frameOf", () => {
	const map = { width: 2048, height: 2048 }

	test("zooms out only as far as the whole map fits the screen", () => {
		const frame = frameOf(map, { width: 512, height: 1024 }, 1)
		const view = fitted(frame)

		expect(map.width * scaleOf(view.zoom)).toBeCloseTo(512)
		expect(zoomAround(view, -99, { dx: 0, dy: 0 }, frame).zoom).toBeCloseTo(-2)
	})

	test("zooms in only to one pixel of the sharpest tiles per screen pixel", () => {
		const frame = frameOf(map, { width: 512, height: 1024 }, 1)

		expect(zoomAround(fitted(frame), 99, { dx: 0, dy: 0 }, frame).zoom).toBe(1)
	})

	test("a screen larger than the sharpest image starts at its sharpest", () => {
		expect(fitted(frameOf(map, { width: 4096, height: 4096 }, 0)).zoom).toBe(0)
	})
})
