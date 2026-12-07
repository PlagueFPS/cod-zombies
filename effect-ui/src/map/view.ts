import { Number as Num, Schema } from "effect"

export const MapView = Schema.Struct({
	centerX: Schema.Finite,
	centerY: Schema.Finite,
	zoom: Schema.Finite,
})

export type MapView = typeof MapView.Type

export interface ImageSize {
	readonly width: number
	readonly height: number
}

/** A box on the image, in image pixels. */
export interface Box {
	readonly minX: number
	readonly minY: number
	readonly maxX: number
	readonly maxY: number
}

export interface OffsetFromCenter {
	readonly dx: number
	readonly dy: number
}

export const MIN_ZOOM = -2

export const MAX_ZOOM = 3

/** How far one press of an arrow key or a pan button moves the map, in screen pixels. */
export const PAN_STEP_PX = 80

const WHOLE_ZOOM_TOLERANCE = 1e-6

export const scaleOf = (zoom: number): number => 2 ** zoom

const clampZoom = Num.clamp({ minimum: MIN_ZOOM, maximum: MAX_ZOOM })

export const clampView = (view: MapView, image: ImageSize): MapView => ({
	centerX: Num.clamp(view.centerX, { minimum: 0, maximum: image.width }),
	centerY: Num.clamp(view.centerY, { minimum: 0, maximum: image.height }),
	zoom: clampZoom(view.zoom),
})

export const centered = (image: ImageSize, zoom = 0): MapView => ({
	centerX: image.width / 2,
	centerY: image.height / 2,
	zoom,
})

export const dragBy = (view: MapView, { dx, dy }: OffsetFromCenter, image: ImageSize): MapView => {
	const scale = scaleOf(view.zoom)

	return clampView(
		{ ...view, centerX: view.centerX - dx / scale, centerY: view.centerY - dy / scale },
		image,
	)
}

export const zoomAround = (
	view: MapView,
	zoom: number,
	anchor: OffsetFromCenter,
	image: ImageSize,
): MapView => {
	const next = clampZoom(zoom)
	const before = scaleOf(view.zoom)
	const after = scaleOf(next)

	return clampView(
		{
			centerX: view.centerX + anchor.dx / before - anchor.dx / after,
			centerY: view.centerY + anchor.dy / before - anchor.dy / after,
			zoom: next,
		},
		image,
	)
}

export const zoomToNextWholeLevel = (
	view: MapView,
	direction: 1 | -1,
	anchor: OffsetFromCenter,
	image: ImageSize,
): MapView =>
	zoomAround(
		view,
		direction === 1
			? Math.floor(view.zoom + WHOLE_ZOOM_TOLERANCE) + 1
			: Math.ceil(view.zoom - WHOLE_ZOOM_TOLERANCE) - 1,
		anchor,
		image,
	)

export const interpolate = (from: MapView, to: MapView, t: number): MapView => ({
	centerX: from.centerX + (to.centerX - from.centerX) * t,
	centerY: from.centerY + (to.centerY - from.centerY) * t,
	zoom: from.zoom + (to.zoom - from.zoom) * t,
})

export const sameView = (a: MapView, b: MapView): boolean =>
	Math.abs(a.centerX - b.centerX) < 0.01 &&
	Math.abs(a.centerY - b.centerY) < 0.01 &&
	Math.abs(a.zoom - b.zoom) < 0.0001

export const viewStyle = (view: MapView, image: ImageSize): string =>
	`--map-x:${view.centerX};--map-y:${view.centerY};--map-scale:${scaleOf(view.zoom)};--map-w:${image.width};--map-h:${image.height}`

export const layerTranslate = (view: MapView): string => {
	const scale = scaleOf(view.zoom)

	return `translate(${-view.centerX * scale}px, ${-view.centerY * scale}px)`
}

/** How much of the viewport a fitted box fills, so its edges keep some room. */
const FIT_FILL = 0.5

/**
 * The view that shows a box of the image, in image pixels, as large as fits. A box with no size,
 * such as pins at one spot, zooms all the way in.
 */
export const fitBox = (box: Box, viewport: ImageSize, image: ImageSize): MapView => {
	const width = box.maxX - box.minX
	const height = box.maxY - box.minY

	const scale = Math.min(
		width > 0 ? (viewport.width * FIT_FILL) / width : Number.POSITIVE_INFINITY,
		height > 0 ? (viewport.height * FIT_FILL) / height : Number.POSITIVE_INFINITY,
	)

	return clampView(
		{
			centerX: (box.minX + box.maxX) / 2,
			centerY: (box.minY + box.maxY) / 2,
			zoom: Number.isFinite(scale) ? Math.log2(scale) : MAX_ZOOM,
		},
		image,
	)
}
