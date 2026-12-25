import { Schema } from "effect"

/** A place on a layer's image, from 0 to 1. */
export const ClickedPoint = Schema.Struct({ x: Schema.Finite, y: Schema.Finite })

export type ClickedPoint = typeof ClickedPoint.Type

/** What the map sends in dev when a click lands on its picture. */
export const CLICKED_MAP = "map:clicked"

/** The point as a map config's `locations` writes it. */
export const locationSource = ({ x, y }: ClickedPoint) =>
	`{ x: ${x.toFixed(3)}, y: ${y.toFixed(3)} }`
