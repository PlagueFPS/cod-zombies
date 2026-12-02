import { it } from "@effect/vitest"
import { Arbitrary, Option, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	imageBounds,
	imageCenter,
	initialCenter,
	toMapPoint,
	toRelativePosition,
} from "@/map-state/geometry"

const dimensions = { width: 2000, height: 1000 }

const unitArb = Arbitrary.schema(Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 })))

describe("toMapPoint", () => {
	test("puts the top left of the image at the top of the map", () => {
		expect(toMapPoint({ x: 0, y: 0 }, Option.some(dimensions))).toEqual({ lat: 1000, lng: 0 })
		expect(toMapPoint({ x: 1, y: 1 }, Option.some(dimensions))).toEqual({ lat: 0, lng: 2000 })
	})

	test("uses the origin until the image loads", () => {
		expect(toMapPoint({ x: 0.5, y: 0.5 }, Option.none())).toEqual({ lat: 0, lng: 0 })
	})

	it.prop("is undone by toRelativePosition", [unitArb, unitArb], ([x, y]) => {
		const back = toRelativePosition(toMapPoint({ x, y }, Option.some(dimensions)), dimensions)

		expect(back.x).toBeCloseTo(x)
		expect(back.y).toBeCloseTo(y)
	})
})

test("centers and bounds the loaded image", () => {
	expect(imageCenter(dimensions)).toEqual([500, 1000])
	expect(initialCenter(Option.some(dimensions))).toEqual([500, 1000])
	expect(imageBounds(Option.some(dimensions))).toEqual([
		[0, 0],
		[1000, 2000],
	])
})

test("falls back to fixed values until the image loads", () => {
	expect(initialCenter(Option.none())).toEqual([1024, 1024])
	expect(imageBounds(Option.none())).toEqual([
		[0, 0],
		[1024, 1024],
	])
})
