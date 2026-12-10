import type { MapConfig, MapConfigLayer } from "@/data/interactive-map"
import { Array as Arr, Option, Schema } from "effect"
import { config as ashesOfTheDamned } from "@/map-configs/ashes-of-the-damned"
import { config as astraMalorum } from "@/map-configs/astra-malorum"
import { config as citadelleDesMorts } from "@/map-configs/citadelle-des-morts"
import { config as kowakujo } from "@/map-configs/kowakujo"
import { config as libertyFalls } from "@/map-configs/liberty-falls"
import { config as paradoxJunction } from "@/map-configs/paradox-junction"
import { config as reckoning } from "@/map-configs/reckoning"
import { config as rexInfernus } from "@/map-configs/rex-infernus"
import { config as shatteredVeil } from "@/map-configs/shattered-veil"
import { config as terminus } from "@/map-configs/terminus"
import { config as theTomb } from "@/map-configs/the-tomb"
import { config as totenreich } from "@/map-configs/totenreich"

export const MapId = Schema.Literals([
	"terminus",
	"astra-malorum",
	"reckoning",
	"ashes-of-the-damned",
	"citadelle-des-morts",
	"liberty-falls",
	"the-tomb",
	"kowakujo",
	"shattered-veil",
	"paradox-junction",
	"rex-infernus",
	"totenreich",
])

export type MapId = typeof MapId.Type

export const maps = {
	terminus: { title: "Terminus", config: terminus },
	"astra-malorum": { title: "Astra Malorum", config: astraMalorum },
	// The map with the most layers, which the layer switcher has to fit.
	reckoning: { title: "Reckoning", config: reckoning },
	// Only the base layer, the one with an 8192 px original. The other three go away.
	"ashes-of-the-damned": {
		title: "Ashes of the Damned",
		config: { ...ashesOfTheDamned, layers: Arr.take(ashesOfTheDamned.layers, 1) },
	},
	"citadelle-des-morts": { title: "Citadelle des Morts", config: citadelleDesMorts },
	"liberty-falls": { title: "Liberty Falls", config: libertyFalls },
	"the-tomb": { title: "The Tomb", config: theTomb },
	kowakujo: { title: "Kowakujo", config: kowakujo },
	"shattered-veil": { title: "Shattered Veil", config: shatteredVeil },
	"paradox-junction": { title: "Paradox Junction", config: paradoxJunction },
	"rex-infernus": { title: "Rex Infernus", config: rexInfernus },
	totenreich: { title: "Totenreich", config: totenreich },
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
export const layerOf = ({ mapId, layerId }: LayerRef): MapConfigLayer =>
	Option.getOrThrowWith(
		Arr.findFirst(layersOf(mapId), layer => layer.id === layerId),
		() => new Error(`No layer ${layerId} in ${mapId}`),
	)
