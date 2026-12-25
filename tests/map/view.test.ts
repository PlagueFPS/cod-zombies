import { it } from "@effect/vitest"
import { Arbitrary, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	clampView,
	dragBy,
	fitBox,
	fitted,
	frameOf,
	locationAt,
	markerScaleAt,
	scaleOf,
	zoomAround,
	zoomToNextWholeLevel,
	type MapView,
} from "@/map/view"

const image = { width: 1024, height: 1024 }

const viewport = { width: 800, height: 600 }

const frame = frameOf(image, viewport, 2)

const between = (minimum: number, maximum: number) =>
	Arbitrary.schema(Schema.Finite.check(Schema.isBetween({ minimum, maximum })))

const viewArb = Arbitrary.all({
	centerX: between(0, 1024),
	centerY: between(0, 1024),
	zoom: between(frame.minZoom, 2),
})

/** The image point shown at an offset from the middle of the screen. */
const pointAt = (view: MapView, dx: number, dy: number) => ({
	x: view.centerX + dx / scaleOf(view.zoom),
	y: view.centerY + dy / scaleOf(view.zoom),
})

test("a point on the screen has the location a marker there would have", () => {
	expect(locationAt(fitted(frame), { dx: 0, dy: 0 }, frame)).toEqual({ x: 0.5, y: 0.5 })
	// At zoom 1, 512 screen pixels cover 256 image pixels, a quarter of the image.
	expect(locationAt({ centerX: 256, centerY: 512, zoom: 1 }, { dx: 512, dy: -512 }, frame)).toEqual(
		{ x: 0.5, y: 0.25 },
	)
})

test("the fitted view shows the whole map and can't zoom out further", () => {
	const { zoom } = fitted(frame)

	expect(1024 * scaleOf(zoom)).toBeLessThanOrEqual(600)
	expect(clampView({ centerX: 512, centerY: 512, zoom: zoom - 1 }, frame).zoom).toBe(zoom)
	expect(clampView({ centerX: 512, centerY: 512, zoom: 9 }, frame).zoom).toBe(2)
})

describe("zooming", () => {
	it.prop(
		"keeps the point under the pointer still, away from the edges",
		[between(-200, 200), between(-150, 150), between(1, 2)],
		([dx, dy, zoom]) => {
			const from = { centerX: 512, centerY: 512, zoom: 1 }
			const to = zoomAround(from, zoom, { dx, dy }, frame)

			expect(pointAt(to, dx, dy).x).toBeCloseTo(pointAt(from, dx, dy).x, 3)
			expect(pointAt(to, dx, dy).y).toBeCloseTo(pointAt(from, dx, dy).y, 3)
		},
	)

	test("steps to whole levels, and stops at the limits", () => {
		const center = { dx: 0, dy: 0 }
		const view = { centerX: 512, centerY: 512, zoom: 0.4 }

		expect(zoomToNextWholeLevel(view, 1, center, frame).zoom).toBe(1)
		expect(zoomToNextWholeLevel({ ...view, zoom: 2 }, 1, center, frame).zoom).toBe(2)
		expect(zoomToNextWholeLevel(fitted(frame), -1, center, frame).zoom).toBe(frame.minZoom)
	})
})

it.prop(
	"a drag never leaves the image",
	[viewArb, between(-5000, 5000), between(-5000, 5000)],
	([view, dx, dy]) => {
		const { centerX, centerY } = dragBy(view, { dx, dy }, frame)

		expect(centerX).toBeGreaterThanOrEqual(0)
		expect(centerX).toBeLessThanOrEqual(1024)
		expect(centerY).toBeGreaterThanOrEqual(0)
		expect(centerY).toBeLessThanOrEqual(1024)
	},
)

test("fits a box on the screen", () => {
	const { centerX, centerY, zoom } = fitBox(
		{ minX: 400, minY: 400, maxX: 600, maxY: 500 },
		viewport,
		frame,
	)

	expect(centerX).toBeCloseTo(500)
	expect(centerY).toBeCloseTo(450)
	expect(200 * scaleOf(zoom)).toBeLessThanOrEqual(800)
})

test("icons shrink while the whole map shows, and reach full size as it opens up", () => {
	expect(markerScaleAt(0.4)).toBeLessThan(1)
	expect(markerScaleAt(0.4)).toBeGreaterThan(0.5)
	expect(markerScaleAt(2)).toBe(1)
	expect(markerScaleAt(4)).toBe(1)
})
