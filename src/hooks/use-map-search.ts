import type { MapMarker } from "@/map-configs/markers"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { Predicate, Array as Arr, String as Str } from "effect"
import { useCallback } from "react"
import { computeIsIncluded, uniqueMarkerIds } from "@/map-state/markers"
import { mapSearchChanges, MapSearchMessage } from "@/map-state/search"

type MapSearchState = {
	include: readonly string[]
	exclude: readonly string[]
	layer?: string
}

export function buildShareableMapSearch(
	markers: MapMarker[],
	{ include, exclude, layer }: MapSearchState,
): Partial<MapSearchState> {
	const allIds = uniqueMarkerIds(markers)

	const visible = Arr.filter(allIds, id => computeIsIncluded(id, include, exclude))
	const hidden = Arr.filter(allIds, id => !computeIsIncluded(id, include, exclude))

	const next: Partial<MapSearchState> = {}

	if (Predicate.isNotUndefined(layer) && !Str.isEmpty(layer)) {
		next.layer = layer
	}

	if (allIds.length === 0 || hidden.length === 0 || visible.length === 0) {
		return {
			include: undefined,
			exclude: undefined,
			...next,
		}
	}

	if (visible.length < hidden.length) {
		return {
			include: visible,
			exclude: undefined,
			...next,
		}
	}

	return {
		include: undefined,
		exclude: hidden,
		...next,
	}
}

export function useMapSearch() {
	const { include, exclude, layer } = useSearch({ from: "/maps/$mapId" })
	const navigate = useNavigate({ from: "/maps/$mapId" })

	const isIncluded = (type: string) => computeIsIncluded(type, include, exclude)

	const dispatch = (message: MapSearchMessage) => {
		const changes = mapSearchChanges({ include, exclude }, message)

		void navigate({ replace: true, search: prev => ({ ...prev, ...changes }) })
	}

	const toggleInclude = (value: string | string[]) =>
		dispatch(MapSearchMessage.IncludeToggled({ ids: Arr.ensure(value) }))

	const toggleExclude = (value: string | string[]) =>
		dispatch(MapSearchMessage.ExcludeToggled({ ids: Arr.ensure(value) }))

	const showAll = () => dispatch(MapSearchMessage.AllShown())

	const hideAll = (markers: MapMarker[]) => dispatch(MapSearchMessage.AllHidden({ markers }))

	const updateLayer = (layerId: string | undefined) =>
		dispatch(MapSearchMessage.LayerSelected({ layerId }))

	const convertIncludeToExclude = useCallback(
		(markers: MapMarker[]) => {
			if (include.length === 0) return

			const changes = mapSearchChanges(
				{ include, exclude: [] },
				MapSearchMessage.IncludeConverted({ markers }),
			)

			void navigate({ replace: true, search: prev => ({ ...prev, ...changes }) })
		},
		[include, navigate],
	)

	const buildShareableSearch = (markers: MapMarker[]) =>
		buildShareableMapSearch(markers, { include, exclude, layer })

	return {
		include,
		exclude,
		layer,
		isIncluded,
		toggleInclude,
		toggleExclude,
		showAll,
		hideAll,
		updateLayer,
		convertIncludeToExclude,
		buildShareableSearch,
	}
}
