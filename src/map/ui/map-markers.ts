import type { MapConfigLayer } from "@/data/interactive-map"
import type { MapSettings } from "@/map/settings"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Order } from "effect"
import { PopoverTrigger } from "effect/ui/kit"
import { boundsOf, centerOf, clusterMarkers } from "@/map/cluster"
import { POPUP_ID } from "@/map/drive-map"
import { markerIconSize } from "@/map/markers"
import { namesWithRoom } from "@/map/names"
import { iconOf, isLabel, numberRepeats, placesOf, type Place } from "@/map/places"
import { markerScaleAt, scaleOf, type Box, type ImageSize } from "@/map/view"

/** Markers closer than this share of an icon's size group, as less of an icon shows than is hidden. */
const GROUP_REACH = 0.6

/** An area with no markers in it zooms to this share of the image around its name. */
const AREA_FALLBACK = 0.05

const at = ({ x, y }: { readonly x: number; readonly y: number }) => `--x:${x};--y:${y}`

const boxAttribute = ({ minX, minY, maxX, maxY }: Box) => `${minX},${minY},${maxX},${maxY}`

/**
 * The box an area's name zooms to: around every marker in it, hidden ones included, so the area
 * frames the same way whatever the filters show.
 */
export const areaBoxOf = (layer: MapConfigLayer, size: ImageSize, name: Place): Box => {
	// A town's box takes in its buildings and what's in them.
	const members = Arr.filter(placesOf(layer), place => place.areas.includes(name.marker.id))

	if (members.length > 0) return boundsOf([name, ...members], size)
	const reach = { x: AREA_FALLBACK * size.width, y: AREA_FALLBACK * size.height }

	return {
		minX: name.x * size.width - reach.x,
		minY: name.y * size.height - reach.y,
		maxX: name.x * size.width + reach.x,
		maxY: name.y * size.height + reach.y,
	}
}

/** Names a group by what it holds. */
const groupName = (group: ReadonlyArray<Place>): string => {
	const titles = Arr.dedupe(Arr.map(group, place => place.title))
	const listed = titles.length > 3 ? [...Arr.take(titles, 3), `${titles.length - 3} more`] : titles

	return `${group.length} markers: ${Arr.join(listed, ", ")}`
}

interface MapMarkersOptions {
	readonly layer: MapConfigLayer
	readonly size: ImageSize
	/** The places the filters show. */
	readonly places: ReadonlyArray<Place>
	/** Null until the map has measured the screen. Nothing shows until then. */
	readonly zoom: number | null
	readonly atMax: boolean
	/** The marker whose popup is open. */
	readonly openPlace: string | null
	readonly settings: MapSettings
}

/**
 * The names and markers on the map. The map is one Tab stop: a press reaches these, and the search
 * beside it reaches them from the keyboard.
 */
export const MapMarkers = <M>(
	h: Html.H<M>,
	{ layer, size, places, zoom, atMax, openPlace, settings }: MapMarkersOptions,
) => {
	const markerButton = (
		kind: "area" | "marker" | "group",
		place: { readonly x: number; readonly y: number },
	) =>
		h.button.attrs({
			"data-slot": "map-marker",
			"data-kind": kind,
			tabindex: "-1",
			style: at(place),
		})

	const areaName = (place: Place) =>
		markerButton("area", place)
			.key(place.key)
			.id(place.key)
			.class(cn("cursor-pointer px-2 py-1 text-sm font-medium whitespace-nowrap text-white"))
			.attrs({
				type: "button",
				"data-map-action": "fit",
				"data-map-box": boxAttribute(areaBoxOf(layer, size, place)),
			})
			.children(place.marker.title)

	const marker = (place: Place) => {
		const px = markerIconSize(place.marker, settings.iconSize)

		return PopoverTrigger(h, {
			element: markerButton("marker", place)
				.key(place.key)
				.id(place.key)
				.attrs({ "aria-label": place.name, style: `${at(place)};--size:${px}` })
				.class(
					cn(
						"cursor-pointer rounded-md outline-none focus-visible:ring-[calc(3px/var(--shrink))] focus-visible:ring-ring",
					),
				),
			props: { open: openPlace === place.key, popupId: POPUP_ID },
		}).children(
			h.img.attrs({
				src: iconOf(place.marker),
				alt: "",
				width: String(px),
				height: String(px),
				// The map image comes first. Icons share what bandwidth it leaves.
				fetchpriority: "low",
				draggable: "false",
			}),
		)
	}

	// The map zooms to the box around the group's markers, then focuses its first one.
	const groupOf = (group: Arr.NonEmptyReadonlyArray<Place>, first: Place, name: string) =>
		markerButton("group", centerOf(group))
			.key(`cluster-${first.key}`)
			.id(`cluster-${first.key}`)
			.class(
				cn(
					"grid size-[calc(var(--group-size)*var(--marker-scale,1))] min-h-6 min-w-6 cursor-pointer place-items-center rounded-full bg-popover/90 text-sm font-semibold text-popover-foreground tabular-nums opacity-(--marker-opacity) shadow-md ring-2 ring-info outline-none focus-visible:ring-4",
				),
			)
			.attrs({
				type: "button",
				"aria-label": name,
				"data-map-action": "fit",
				"data-map-box": boxAttribute(boundsOf(group, size)),
				"data-map-focus": first.key,
			})
			.children(String(group.length))

	if (zoom === null) return []
	const scale = scaleOf(zoom)

	const names = Arr.map(
		namesWithRoom(Arr.filter(places, isLabel), size, atMax ? Number.POSITIVE_INFINITY : scale),
		areaName,
	)

	const markers = Arr.filter(places, place => !isLabel(place))

	// Markers group only when their icons would overlap on screen. The open marker stays out of any
	// group, so its popup keeps pointing at it.
	const groups =
		settings.groupMarkers && !atMax
			? [
					...clusterMarkers(
						Arr.filter(markers, place => place.key !== openPlace),
						size,
						scale,
						settings.iconSize * markerScaleAt(scale) * GROUP_REACH,
					),
					...Arr.map(
						Arr.filter(markers, place => place.key === openPlace),
						place => Arr.of(place),
					),
				]
			: Arr.map(markers, place => Arr.of(place))

	// Markers keep the order of their first item. Opening a marker then never moves its button,
	// which would take the focus off it.
	const order = new Map(Arr.map(markers, (place, index) => [place.key, index]))

	const markerOrder = Order.mapInput(Order.Number, (group: Arr.NonEmptyReadonlyArray<Place>) =>
		Arr.min(
			Arr.map(group, place => order.get(place.key) ?? 0),
			Order.Number,
		),
	)

	const crowded = Arr.filter(groups, group => group.length > 1)
	const crowdedNames = numberRepeats(Arr.map(crowded, groupName))

	return [
		...names,
		...Arr.map(Arr.sort(groups, markerOrder), group =>
			group.length === 1
				? marker(group[0])
				: groupOf(group, group[0], crowdedNames[crowded.indexOf(group)] ?? ""),
		),
	]
}
