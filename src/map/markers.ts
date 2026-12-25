import type { MapConfig, MapConfigLayer } from "@/data/interactive-map"
import type { MapMarker } from "@/data/map-configs/markers"
import type { MapRoute } from "@/map/toggle-filter"
import { Array as Arr, Match, Option } from "effect"

/** The id a marker is filtered by: its type when it has one, otherwise its own id. */
export const markerFilterId = (marker: Pick<MapMarker, "id" | "type">): string =>
	marker.type ?? marker.id

/** Every filter id a layer has, in the order its markers are listed. */
export const uniqueMarkerIds = (markers: ReadonlyArray<MapMarker>): ReadonlyArray<string> =>
	Arr.dedupe(Arr.map(markers, markerFilterId))

/**
 * The layer a link asks for: the first one without an id, and none when the map has no such layer.
 * Ids a layer had before it was renamed still find it.
 */
export const findLayer = (
	layers: ReadonlyArray<MapConfigLayer>,
	layerId: string | undefined,
): Option.Option<MapConfigLayer> =>
	layerId === undefined || layerId === ""
		? Arr.head(layers)
		: Arr.findFirst(
				layers,
				layer => layer.id === layerId || (layer.formerIds ?? []).includes(layerId),
			)

/** The layer a map's page shows. An address that names an unknown one never gets that far. */
export const shownLayer = ({ layers }: MapConfig, { search }: MapRoute): MapConfigLayer =>
	Option.getOrElse(findLayer(layers, search.layer), () => layers[0])

/** Pixel size of a marker icon for the chosen base size. */
export const markerIconSize = (
	{ id, type }: Pick<MapMarker, "id" | "type">,
	baseSize: number,
): number => {
	if (type === "perk" && id !== "der-wunderfizz") return Math.floor(baseSize * 0.75)

	return Match.value(id).pipe(
		Match.when("void-claw-pedestal", () => Math.floor(baseSize * 1.75)),
		Match.whenOr("shovel", "aether-plant-spray", () => Math.floor(baseSize * 1.5)),
		Match.when("aether-crystal", () => Math.floor(baseSize * 1.25)),
		Match.orElse(() => baseSize),
	)
}
