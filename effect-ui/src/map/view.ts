import { Schema } from "effect"

export const MapView = Schema.Struct({
	centerX: Schema.Number,
	centerY: Schema.Number,
	zoom: Schema.Number,
})

export type MapView = typeof MapView.Type

export interface ImageSize {
	readonly width: number
	readonly height: number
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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export const clampView = (view: MapView, image: ImageSize): MapView => ({
	centerX: clamp(view.centerX, 0, image.width),
	centerY: clamp(view.centerY, 0, image.height),
	zoom: clamp(view.zoom, MIN_ZOOM, MAX_ZOOM),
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
	const next = clamp(zoom, MIN_ZOOM, MAX_ZOOM)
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

export const stageTransform = (view: MapView): string =>
	`${layerTranslate(view)} scale(${scaleOf(view.zoom)})`
