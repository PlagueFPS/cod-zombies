import { Array as Arr, String as Str } from "effect"
import { makeAutocompleteFilter } from "effect/ui/kit"
import { isLabel, type Place } from "./places"

/** One result in the map search: an area, or a marker in one. */
export interface SearchEntry {
	/** The place's key, which is also its button's id on the map. */
	readonly value: string
	readonly kind: "area" | "marker"
	/** What the list shows and the input takes when picked, "Ammo Cache in Museum Infinitum". */
	readonly label: string
	/** The label plus the marker's kind, so "perk" finds every perk. */
	readonly matches: string
}

/**
 * Every area on the layer, each followed by its markers, in the order the map data lists them.
 * `kindOf` names a marker's kind, as its filter in the sidebar does.
 */
export const searchEntriesOf = (
	places: ReadonlyArray<Place>,
	kindOf: (place: Place) => string,
): ReadonlyArray<SearchEntry> => {
	// An area can show its name in more than one spot. It's one result, at its first name.
	const areas = Arr.dedupeWith(
		Arr.filter(places, isLabel),
		(a: Place, b: Place) => a.marker.id === b.marker.id,
	)

	const markers = Arr.filter(places, place => !isLabel(place))

	return Arr.flatMap(areas, area => {
		const title = area.marker.title

		return [
			{ value: area.key, kind: "area" as const, label: title, matches: title },
			...Arr.map(
				Arr.filter(markers, marker => marker.area === area.marker.id),
				marker => {
					const label = `${marker.name} in ${title}`

					return {
						value: marker.key,
						kind: "marker" as const,
						label,
						matches: `${label} ${kindOf(marker)}`,
					}
				},
			),
		]
	})
}

const filter = makeAutocompleteFilter()

// "in" joins a marker to its area, "Ammo Cache in Museum Infinitum", so a query may use it or not.
const STOP_WORDS = new Set(["in"])

/** The entries that hold every word of the query, in any order. An empty query keeps them all. */
export const searchFor = (
	entries: ReadonlyArray<SearchEntry>,
	query: string,
): ReadonlyArray<SearchEntry> => {
	const words = Arr.filter(
		Str.split(/\s+/)(Str.trim(query)),
		word => word !== "" && !STOP_WORDS.has(Str.toLowerCase(word)),
	)

	return Arr.filter(entries, entry =>
		Arr.every(words, word => filter.contains(entry.matches, word)),
	)
}
