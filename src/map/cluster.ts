import type { Box, ImageSize } from "@/map/view"
import { Array as Arr, Option, Number as Num } from "effect"

/** A point on the image, from the top left at 0 to the bottom right at 1. */
export interface MarkerPoint {
	readonly x: number
	readonly y: number
}

/**
 * Groups markers that would sit closer than `radius` screen pixels at `scale`. Each marker joins
 * the first group whose first marker is in reach, so the same markers always group the same way.
 * A group of one is a marker on its own.
 */
export const clusterMarkers = <M extends MarkerPoint>(
	markers: ReadonlyArray<M>,
	image: ImageSize,
	scale: number,
	radius: number,
): ReadonlyArray<Arr.NonEmptyReadonlyArray<M>> => {
	const reach = radius / scale

	const inReach = (seed: M, marker: M) =>
		Math.hypot((marker.x - seed.x) * image.width, (marker.y - seed.y) * image.height) < reach

	return Arr.reduce(markers, Arr.empty<Arr.NonEmptyReadonlyArray<M>>(), (groups, marker) =>
		Option.match(
			Arr.findFirstIndex(groups, ([seed]) => inReach(seed, marker)),
			{
				onNone: () => Arr.append(groups, Arr.of(marker)),
				onSome: index =>
					Arr.map(groups, (group, i) => (i === index ? Arr.append(group, marker) : group)),
			},
		),
	)
}

const mean = (values: ReadonlyArray<number>): number => Num.sumAll(values) / values.length

/** The middle of a group's markers, where its button sits. */
export const centerOf = (markers: ReadonlyArray<MarkerPoint>): MarkerPoint => ({
	x: mean(Arr.map(markers, marker => marker.x)),
	y: mean(Arr.map(markers, marker => marker.y)),
})

/** The box around a group's markers, in image pixels. */
export const boundsOf = (
	markers: Arr.NonEmptyReadonlyArray<MarkerPoint>,
	image: ImageSize,
): Box => {
	const xs = Arr.map(markers, marker => marker.x * image.width)
	const ys = Arr.map(markers, marker => marker.y * image.height)

	return {
		minX: Arr.min(xs, Num.Order),
		minY: Arr.min(ys, Num.Order),
		maxX: Arr.max(xs, Num.Order),
		maxY: Arr.max(ys, Num.Order),
	}
}
