import { Option } from "effect"

export interface ImageDimensions {
	readonly width: number
	readonly height: number
}

/** A point on the map image. `lat` grows upwards from the bottom edge. */
export interface MapPoint {
	readonly lat: number
	readonly lng: number
}

/** A position relative to the image, from the top left at 0 to the bottom right at 1. */
export interface RelativePosition {
	readonly x: number
	readonly y: number
}

export const toMapPoint = (
	{ x, y }: RelativePosition,
	dimensions: Option.Option<ImageDimensions>,
): MapPoint =>
	Option.match(dimensions, {
		onNone: () => ({ lat: 0, lng: 0 }),
		onSome: ({ width, height }) => ({ lat: height - y * height, lng: x * width }),
	})

export const toRelativePosition = (
	{ lat, lng }: MapPoint,
	{ width, height }: ImageDimensions,
): RelativePosition => ({ x: lng / width, y: 1 - lat / height })

export const imageCenter = ({ width, height }: ImageDimensions): [number, number] => [
	height / 2,
	width / 2,
]

/** Where the map opens. The image size is unknown until it loads. */
export const initialCenter = (dimensions: Option.Option<ImageDimensions>): [number, number] =>
	Option.match(dimensions, {
		onNone: () => [1024, 1024],
		onSome: imageCenter,
	})

export const imageBounds = (
	dimensions: Option.Option<ImageDimensions>,
): [[number, number], [number, number]] =>
	Option.match(dimensions, {
		onNone: () => [
			[0, 0],
			[1024, 1024],
		],
		onSome: ({ width, height }) => [
			[0, 0],
			[height, width],
		],
	})
