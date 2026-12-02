import type { MapMarker } from "@/map-configs/markers"
import { Array as Arr, Data } from "effect"
import { uniqueMarkerIds } from "@/map-state/markers"

/** The marker filters currently in the URL. */
export interface MapFilters {
	readonly include: readonly string[]
	readonly exclude: readonly string[]
}

export type MapSearchMessage = Data.TaggedEnum<{
	IncludeToggled: { readonly ids: readonly string[] }
	ExcludeToggled: { readonly ids: readonly string[] }
	AllShown: {}
	AllHidden: { readonly markers: readonly MapMarker[] }
	LayerSelected: { readonly layerId: string | undefined }
	IncludeConverted: { readonly markers: readonly MapMarker[] }
}>

export const MapSearchMessage = Data.taggedEnum<MapSearchMessage>()

/** Search params to replace. An `undefined` value removes the param. */
export interface MapSearchChanges {
	include?: readonly string[] | undefined
	exclude?: readonly string[] | undefined
	layer?: string | undefined
}

/** Removes the whole group when any of it is listed, otherwise adds all of it. */
const toggleGroup = (listed: readonly string[], group: readonly string[]) =>
	Arr.some(group, id => listed.includes(id))
		? Arr.filter(listed, id => !group.includes(id))
		: [...listed, ...group]

/** Ids left out of a non-empty include list. */
const excludedByInclude = (include: readonly string[], markers: readonly MapMarker[]) =>
	Arr.filter(uniqueMarkerIds(markers), id => !include.includes(id))

/**
 * The search params a message changes. Params that are missing from the result keep their value
 * in the URL, which owns this state.
 */
export const mapSearchChanges = (
	filters: MapFilters,
	message: MapSearchMessage,
): MapSearchChanges =>
	MapSearchMessage.$match(message, {
		IncludeToggled: ({ ids }): MapSearchChanges => ({
			include: toggleGroup(filters.include, ids),
		}),
		ExcludeToggled: ({ ids }) => ({ exclude: toggleGroup(filters.exclude, ids) }),
		AllShown: () => ({ include: undefined, exclude: undefined }),
		AllHidden: ({ markers }) => ({ include: undefined, exclude: uniqueMarkerIds(markers) }),
		LayerSelected: ({ layerId }) => ({ layer: layerId }),
		IncludeConverted: ({ markers }) =>
			filters.include.length === 0
				? {}
				: { include: undefined, exclude: excludedByInclude(filters.include, markers) },
	})
