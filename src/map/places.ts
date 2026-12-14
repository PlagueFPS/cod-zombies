import type { MapConfigLayer } from "@/data/interactive-map"
import type { Location, MapMarker, MarkerCategory } from "@/map-configs/markers"
import type { ImagePaths } from "@/types/generated/image-paths.gen"
import { Array as Arr, Option, Record as Rec, String as Str } from "effect"
import { markerFilterId } from "@/map/markers"
import { capitalize } from "@/utils/shared-functions"

/** One location of a marker on a layer. */
export interface Place {
	readonly key: string
	readonly marker: MapMarker
	readonly location: Location
	/** The filter that shows or hides it. */
	readonly filterId: string
	readonly x: number
	readonly y: number
	readonly title: string
	/** The title, numbered when it repeats in the layer, so each button's name is its own. */
	readonly name: string
	readonly description: string
	/**
	 * The id of the area name it sits in. On a layer with one area name, that one. An area name
	 * can sit in a larger area too, as a building does in its town.
	 */
	readonly area: string | undefined
	/** The ids of the areas it sits in, the nearest first: its building, then its town. */
	readonly areas: ReadonlyArray<string>
	/** The name of `area`. */
	readonly areaTitle: string | undefined
}

export const isLabel = (place: Place): boolean => place.marker.type === "label"

// Layers are fixed config, so each one's places are worked out once.
const cache = new WeakMap<MapConfigLayer, ReadonlyArray<Place>>()

export const placesOf = (layer: MapConfigLayer): ReadonlyArray<Place> => {
	const cached = cache.get(layer)

	if (cached !== undefined) return cached
	const places = placesIn(layer)

	cache.set(layer, places)

	return places
}

const placesIn = (layer: MapConfigLayer): ReadonlyArray<Place> => {
	const areas = Arr.filter(layer.markers, marker => marker.type === "label")
	const onlyArea = areas.length === 1 ? areas[0]?.id : undefined

	const places = Arr.flatMap(layer.markers, marker =>
		Arr.map(marker.locations, (location, index) => ({
			key: `${layer.id}-${marker.id}-${index}`,
			marker,
			location,
			filterId: markerFilterId(marker),
			x: location.x,
			y: location.y,
			title: location.title || marker.title,
			description: location.description || marker.description,
			area: location.area ?? (marker.type === "label" ? undefined : onlyArea),
		})),
	)

	// Labels have no button, so only buttons count toward a repeated name.
	const buttons = Arr.filter(places, place => place.marker.type !== "label")

	const names = new Map(
		Arr.zip(
			Arr.map(buttons, place => place.key),
			numberRepeats(Arr.map(buttons, place => place.title)),
		),
	)

	const parents = new Map(
		Arr.flatMap(places, place =>
			place.marker.type === "label" && place.area !== undefined
				? [[place.marker.id, place.area] as const]
				: [],
		),
	)

	const areaTitles = new Map(Arr.map(areas, ({ id, title }) => [id, title]))

	const areasOf = (area: string | undefined) => {
		const chain: Array<string> = []

		for (let at = area; at !== undefined && !chain.includes(at); at = parents.get(at))
			chain.push(at)

		return chain
	}

	return Arr.map(places, place => ({
		...place,
		name: names.get(place.key) ?? place.title,
		areas: areasOf(place.area),
		areaTitle: place.area === undefined ? undefined : areaTitles.get(place.area),
	}))
}

/** Numbers each name that repeats, `Door (2 of 3)`, so every button's name is its own. */
export const numberRepeats = (names: ReadonlyArray<string>): ReadonlyArray<string> => {
	const totals = Arr.groupBy(names, name => name)
	const seen = new Map<string, number>()

	return Arr.map(names, name => {
		const total = totals[name]?.length ?? 1

		if (total === 1) return name
		const nth = (seen.get(name) ?? 0) + 1

		seen.set(name, nth)

		// A name that ends in an aside takes the count inside it, so a screen reader reads one aside.
		return Str.endsWith(")")(name)
			? `${Str.slice(0, -1)(name)}, ${nth} of ${total})`
			: `${name} (${nth} of ${total})`
	})
}

/** A marker's icon: its own, or the one saved under its id. */
export const iconOf = (marker: MapMarker): ImagePaths =>
	Option.getOrElse(
		marker.icon,
		// SAFETY: tests/data/interactive-map.test.ts checks that every marker's icon is a file.
		() => `/icons/${marker.category}/${marker.id}.webp` as ImagePaths,
	)

/** The order the sidebar lists categories in. */
export const CATEGORIES: ReadonlyArray<MarkerCategory> = [
	"general",
	"equipment",
	"upgrades",
	"objectives",
	"transportation",
	"intel",
]

/** A switch in the sidebar, which shows or hides every location its filter id covers. */
export interface Filter {
	readonly id: string
	readonly title: string
	/** A marker it covers, whose icon it shows. */
	readonly marker: MapMarker
	readonly count: number
}

/** A layer's filters by category, leaving out categories it has no markers in. */
export const filtersOf = (
	layer: MapConfigLayer,
): ReadonlyArray<{ readonly category: MarkerCategory; readonly filters: ReadonlyArray<Filter> }> =>
	Arr.flatMap(CATEGORIES, category => {
		const markers = Arr.filter(layer.markers, marker => marker.category === category)
		const byId = Arr.groupBy(markers, markerFilterId)

		const filters = Arr.map(Rec.toEntries(byId), ([id, [first, ...rest]]) => ({
			id,
			title: capitalize(id),
			marker: first,
			count: Arr.reduce([first, ...rest], 0, (sum, marker) => sum + marker.locations.length),
		}))

		return filters.length === 0 ? [] : [{ category, filters }]
	})
