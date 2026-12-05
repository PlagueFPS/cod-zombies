import type { MapConfig, MapConfigLayer } from "@/data/interactive-map"
import { Option, Schema } from "effect"
import { config as astraMalorum } from "@/map-configs/astra-malorum"
import { config as terminus } from "@/map-configs/terminus"

export const MapId = Schema.Literals(["terminus", "astra-malorum"])

export type MapId = typeof MapId.Type

interface MapEntry {
	readonly title: string
	readonly config: MapConfig
}

export const maps = {
	terminus: { title: "Terminus", config: terminus },
	"astra-malorum": { title: "Astra Malorum", config: astraMalorum },
} satisfies Record<MapId, MapEntry>

export const isMapId = (id: string): id is MapId => Object.hasOwn(maps, id)

/** A map's first layer has the map's own URL. Every other layer adds its id. */
export interface LayerRef {
	readonly mapId: MapId
	readonly layerId: string
}

const layersOf = (mapId: MapId): ReadonlyArray<MapConfigLayer> => maps[mapId].config.layers

export const findLayer = (mapId: string, layerId?: string): Option.Option<LayerRef> => {
	if (!isMapId(mapId)) return Option.none()
	const layers = layersOf(mapId)
	const layer = layerId === undefined ? layers[0] : layers.find(l => l.id === layerId)

	return layer === undefined ? Option.none() : Option.some({ mapId, layerId: layer.id })
}

/** Only for refs from `findLayer` or `allLayers`, whose layer exists. */
export const layerOf = ({ mapId, layerId }: LayerRef): MapConfigLayer => {
	const layer = layersOf(mapId).find(l => l.id === layerId)

	if (layer === undefined) throw new Error(`No layer ${layerId} in ${mapId}`)

	return layer
}

export const allLayers = (mapId: MapId): ReadonlyArray<LayerRef> =>
	layersOf(mapId).map(layer => ({ mapId, layerId: layer.id }))

export const isFirstLayer = ({ mapId, layerId }: LayerRef): boolean =>
	layersOf(mapId)[0]?.id === layerId
