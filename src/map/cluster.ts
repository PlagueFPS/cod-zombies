import type { Box, ImageSize } from "@/map/view"
import { Array as Arr, Option } from "effect"

/** A point on the image, from the top left at 0 to the bottom right at 1. */
export interface Pin {
	readonly x: number
	readonly y: number
}

/**
 * Groups pins that would sit closer than `radius` screen pixels at `scale`. Each pin joins the
 * first group whose first pin is in reach, so the same pins always group the same way. A group
 * of one is a pin on its own.
 */
export const clusterPins = <P extends Pin>(
	pins: ReadonlyArray<P>,
	image: ImageSize,
	scale: number,
	radius: number,
): ReadonlyArray<Arr.NonEmptyReadonlyArray<P>> => {
	const reach = radius / scale

	const inReach = (seed: P, pin: P) =>
		Math.hypot((pin.x - seed.x) * image.width, (pin.y - seed.y) * image.height) < reach

	return Arr.reduce(pins, Arr.empty<Arr.NonEmptyReadonlyArray<P>>(), (groups, pin) =>
		Option.match(
			Arr.findFirstIndex(groups, ([seed]) => inReach(seed, pin)),
			{
				onNone: () => Arr.append(groups, Arr.of(pin)),
				onSome: index =>
					Arr.map(groups, (group, i) => (i === index ? Arr.append(group, pin) : group)),
			},
		),
	)
}

const mean = (values: ReadonlyArray<number>): number =>
	Arr.reduce(values, 0, (sum, value) => sum + value) / values.length

/** The middle of a group's pins, where its button sits. */
export const centerOf = (pins: ReadonlyArray<Pin>): Pin => ({
	x: mean(Arr.map(pins, pin => pin.x)),
	y: mean(Arr.map(pins, pin => pin.y)),
})

/** The box around a group's pins, in image pixels. */
export const boundsOf = (pins: ReadonlyArray<Pin>, image: ImageSize): Box => {
	const xs = Arr.map(pins, pin => pin.x * image.width)
	const ys = Arr.map(pins, pin => pin.y * image.height)

	return {
		minX: Math.min(...xs),
		minY: Math.min(...ys),
		maxX: Math.max(...xs),
		maxY: Math.max(...ys),
	}
}
