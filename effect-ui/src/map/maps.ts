import type { MapConfig, MapConfigLayer } from "@/data/interactive-map"
import { Array as Arr, Option, Schema } from "effect"
import { config as astraMalorum } from "@/map-configs/astra-malorum"
import { config as terminus } from "@/map-configs/terminus"

export const MapId = Schema.Literals(["terminus", "astra-malorum"])

export type MapId = typeof MapId.Type

export const maps = {
	terminus: { title: "Terminus", config: terminus },
	"astra-malorum": { title: "Astra Malorum", config: astraMalorum },
} satisfies Record<MapId, { readonly title: string; readonly config: MapConfig }>

/** A map's first layer has the map's own URL. Every other layer adds its id. */
export interface LayerRef {
	readonly mapId: MapId
	readonly layerId: string
}

const layersOf = (mapId: MapId): ReadonlyArray<MapConfigLayer> => maps[mapId].config.layers

export const allLayers = (mapId: MapId): ReadonlyArray<LayerRef> =>
	Arr.map(layersOf(mapId), layer => ({ mapId, layerId: layer.id }))

export const isFirstLayer = ({ mapId, layerId }: LayerRef): boolean =>
	layersOf(mapId)[0]?.id === layerId

/** The map's layer with this id, or its first layer without one. */
export const findLayer = (mapId: MapId, layerId?: string): Option.Option<LayerRef> =>
	Arr.findFirst(allLayers(mapId), ref => layerId === undefined || ref.layerId === layerId)

/** Only for refs from `findLayer` or `allLayers`, whose layer exists. */
export const layerOf = ({ mapId, layerId }: LayerRef): MapConfigLayer => {
	const layer = Arr.findFirst(layersOf(mapId), l => l.id === layerId)

	if (Option.isNone(layer)) throw new Error(`No layer ${layerId} in ${mapId}`)

	return layer.value
}
