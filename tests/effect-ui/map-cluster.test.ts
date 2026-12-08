import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Order, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { boundsOf, centerOf, clusterPins, type Pin } from "../../effect-ui/src/map/cluster"
import { fitBox } from "../../effect-ui/src/map/view"

const image = { width: 1000, height: 1000 }

// Pins 20 image pixels apart, and one far away.
const pins = [
	{ id: "a", x: 0.1, y: 0.1 },
	{ id: "b", x: 0.12, y: 0.1 },
	{ id: "c", x: 0.9, y: 0.9 },
]

const ids = (groups: ReadonlyArray<ReadonlyArray<{ readonly id: string }>>) =>
	Arr.map(groups, group => Arr.map(group, pin => pin.id))

describe("clusterPins", () => {
	test("pins within the radius on screen group, and split as the map zooms in", () => {
		// At scale 1 the near pins are 20 screen pixels apart, inside a 40 pixel radius.
		expect(ids(clusterPins(pins, image, 1, 40))).toEqual([["a", "b"], ["c"]])
		// At scale 4 they are 80 apart.
		expect(ids(clusterPins(pins, image, 4, 40))).toEqual([["a"], ["b"], ["c"]])
	})

	test("every pin lands in exactly one group", () => {
		const many = Array.from({ length: 200 }, (_, i) => ({
			id: String(i),
			x: ((i * 37) % 100) / 100,
			y: ((i * 61) % 100) / 100,
		}))

		for (const scale of [0.25, 1, 8]) {
			const flat = Arr.flatten(ids(clusterPins(many, image, scale, 40)))

			expect(flat).toHaveLength(many.length)
			expect(new Set(flat)).toEqual(new Set(Arr.map(many, pin => pin.id)))
		}
	})

	test("a group's center and bounds cover its pins", () => {
		const group = pins.slice(0, 2)

		expect(centerOf(group)).toEqual({ x: 0.11, y: 0.1 })
		expect(boundsOf(group, image)).toEqual({ minX: 100, minY: 100, maxX: 120, maxY: 100 })
	})
})

describe("fitBox", () => {
	const viewport = { width: 800, height: 600 }
	const frame = { ...image, minZoom: -2, maxZoom: 3 }

	test("shows the box at half the viewport, centered on it", () => {
		// 100 wide in a 800 wide viewport fills half at scale 4.
		expect(fitBox({ minX: 100, minY: 100, maxX: 200, maxY: 120 }, viewport, frame)).toEqual({
			centerX: 150,
			centerY: 110,
			zoom: 2,
		})
	})

	test("a box with no size zooms all the way in", () => {
		expect(fitBox({ minX: 5, minY: 5, maxX: 5, maxY: 5 }, viewport, frame).zoom).toBe(3)
	})
})

const unit = Schema.Finite.check(Schema.isBetween({ minimum: 0, maximum: 1 }))

const pinsArb = Arbitrary.array(Arbitrary.schema(Schema.Struct({ x: unit, y: unit })), {
	maxLength: 60,
}).pipe(Arbitrary.map(Arr.map((pin, i) => ({ ...pin, id: String(i) }))))

const scaleArb = Arbitrary.schema(
	Schema.Finite.check(Schema.isBetween({ minimum: 0.05, maximum: 8 })),
)

const radiusArb = Arbitrary.schema(Schema.Int.check(Schema.isBetween({ minimum: 16, maximum: 64 })))

const screenDistance = (a: Pin, b: Pin, scale: number) =>
	Math.hypot((a.x - b.x) * image.width, (a.y - b.y) * image.height) * scale

describe("clusterPins properties", () => {
	it.prop(
		"every pin lands in exactly one group",
		[pinsArb, scaleArb, radiusArb],
		([pins, scale, radius]) => {
			const flat = Arr.flatten(ids(clusterPins(pins, image, scale, radius)))

			expect(Arr.sort(flat, Order.String)).toEqual(
				Arr.sort(
					Arr.map(pins, pin => pin.id),
					Order.String,
				),
			)
		},
	)

	it.prop(
		"a group only holds pins that would overlap its first one",
		[pinsArb, scaleArb, radiusArb],
		([pins, scale, radius]) => {
			for (const [seed, ...rest] of clusterPins(pins, image, scale, radius))
				for (const pin of rest) expect(screenDistance(seed, pin, scale)).toBeLessThan(radius)
		},
	)

	it.prop(
		"pins that start groups never overlap each other",
		[pinsArb, scaleArb, radiusArb],
		([pins, scale, radius]) => {
			const seeds = Arr.map(clusterPins(pins, image, scale, radius), group => group[0])

			for (const [i, a] of seeds.entries())
				for (const b of seeds.slice(i + 1))
					expect(screenDistance(a, b, scale)).toBeGreaterThanOrEqual(radius)
		},
	)

	it.prop(
		"a group's bounds hold all its pins",
		[pinsArb, scaleArb, radiusArb],
		([pins, scale, radius]) => {
			for (const group of clusterPins(pins, image, scale, radius)) {
				const box = boundsOf(group, image)

				for (const pin of group) {
					expect(pin.x * image.width).toBeGreaterThanOrEqual(box.minX)
					expect(pin.x * image.width).toBeLessThanOrEqual(box.maxX)
					expect(pin.y * image.height).toBeGreaterThanOrEqual(box.minY)
					expect(pin.y * image.height).toBeLessThanOrEqual(box.maxY)
				}
			}
		},
	)
})
