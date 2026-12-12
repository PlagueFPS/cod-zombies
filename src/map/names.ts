import type { Place } from "@/map/places"
import type { ImageSize } from "@/map/view"
import { Array as Arr, Order } from "effect"

// About what a name takes in the labels' type, as the server and the browser can't measure alike.
const LETTER_PX = 7

const PADDING_PX = 8

const HEIGHT_PX = 20

const byDepth = Order.mapInput(Order.Number, (place: Place) => place.areas.length)

/**
 * The area names with room on the map at a scale. A name that would run over another waits until
 * the map is zoomed in. A town's name goes before its buildings'.
 */
export const namesWithRoom = (
	names: ReadonlyArray<Place>,
	size: ImageSize,
	scale: number,
): ReadonlyArray<Place> =>
	Arr.reduce(Arr.sort(names, byDepth), Arr.empty<Place>(), (shown, name) => {
		const halfWidth = ({ marker }: Place) => (marker.title.length * LETTER_PX + PADDING_PX) / 2

		const runsOver = (other: Place) =>
			Math.abs(name.x - other.x) * size.width * scale < halfWidth(name) + halfWidth(other) &&
			Math.abs(name.y - other.y) * size.height * scale < HEIGHT_PX

		return Arr.some(shown, runsOver) ? shown : Arr.append(shown, name)
	})
