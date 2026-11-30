import type { MapConfigLayer } from "@/data/interactive-map"
import type { MapMarker, MarkerCategory } from "@/map-configs/markers"
import { Array as Arr, Match, Option, Predicate, String as Str } from "effect"

/** The id a marker is filtered by: its type when it has one, otherwise its own id. */
export const markerFilterId = (marker: MapMarker): string => marker.type || marker.id

export const uniqueMarkerIds = (markers: readonly MapMarker[]): string[] =>
	Array.from(new Set(Arr.map(markers, markerFilterId)))

export function computeIsIncluded(
	type: string,
	include: readonly string[],
	exclude: readonly string[],
): boolean {
	const inIncludeList = include.length === 0 || include.includes(type)
	const isExcluded = exclude.includes(type)

	return (include.length === 0 && !isExcluded) || (inIncludeList && !isExcluded)
}

const isBlankLayerId = (layerId: string | undefined): layerId is undefined | "" =>
	Predicate.isUndefined(layerId) || Str.isEmpty(layerId)

/** The layer to show as selected. An unknown id falls back to the first layer. */
export const selectedLayer = <A extends { readonly id: string }>(
	layers: readonly A[],
	layerId: string | undefined,
): Option.Option<A> =>
	(isBlankLayerId(layerId)
		? Option.none()
		: Arr.findFirst(layers, layer => layer.id === layerId)
	).pipe(Option.orElse(() => Arr.head(layers)))

/** Markers listed for a layer. An unknown id lists none. */
export const layerMarkers = (
	layers: readonly MapConfigLayer[],
	layerId: string | undefined,
): MapMarker[] =>
	(isBlankLayerId(layerId)
		? Arr.head(layers)
		: Arr.findFirst(layers, layer => layer.id === layerId)
	).pipe(
		Option.match({
			onNone: () => [],
			onSome: layer => layer.markers,
		}),
	)

const matchesKey = (key: string) => (marker: MapMarker) => marker.type === key || marker.id === key

/** The first marker whose type or id is `key`. */
export const findMarker = (markers: readonly MapMarker[], key: string) =>
	Arr.findFirst(markers, matchesKey(key))

export const hasMarker = (markers: readonly MapMarker[], key: string) =>
	Arr.some(markers, matchesKey(key))

export const hasCategory = (markers: readonly MapMarker[], category: MarkerCategory) =>
	Arr.some(markers, marker => marker.category === category)

export const countLocations = (markers: readonly MapMarker[], key: string) =>
	Arr.reduce(
		Arr.filter(markers, matchesKey(key)),
		0,
		(sum, marker) => sum + marker.locations.length,
	)

/** Pixel size of a marker icon for the chosen base size. */
export function markerIconSize({ id, type }: Pick<MapMarker, "id" | "type">, baseSize: number) {
	if (type === "perk" && id !== "der-wunderfizz") return Math.floor(baseSize * 0.75)

	return Match.value(id).pipe(
		Match.when("void-claw-pedestal", () => Math.floor(baseSize * 1.75)),
		Match.whenOr("shovel", "aether-plant-spray", () => Math.floor(baseSize * 1.5)),
		Match.when("aether-crystal", () => Math.floor(baseSize * 1.25)),
		Match.orElse(() => baseSize),
	)
}
