import type { MapConfig, MapConfigLayer } from "@/data/interactive-map"
import { Array as Arr, Option, Schema } from "effect"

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

interface MapEntry {
	readonly title: string
	/** Each layer's id and title, which links and the layer switcher need before the markers. */
	readonly layers: ReadonlyArray<{ readonly id: string; readonly title: string }>
	/** The markers, in a chunk of their own, so a page loads its own map only. */
	readonly load: () => Promise<ConfigModule>
}

interface ConfigModule {
	readonly config: MapConfig
}

/** Every map, written out by hand. A test checks it against the configs. */
export const maps = {
	terminus: {
		title: "Terminus",
		layers: [
			{ id: "main", title: "Main" },
			{ id: "underground", title: "Underground" },
		],
		load: () => import("../../../src/map-configs/terminus"),
	},
	"astra-malorum": {
		title: "Astra Malorum",
		layers: [
			{ id: "main", title: "Main" },
			{ id: "mars", title: "Mars" },
		],
		load: () => import("../../../src/map-configs/astra-malorum"),
	},
	// The map with the most layers, which the layer switcher has to fit.
	reckoning: {
		title: "Reckoning",
		layers: [
			{ id: "t1-project-janus-reception", title: "T1 Project Janus Reception" },
			{ id: "t1-mutant-research-lab", title: "T1 Mutant Research Lab" },
			{ id: "t1-quantum-computing-core", title: "T1 Quantum Computing Core" },
			{ id: "t1-executive-suite", title: "T1 Executive Suite" },
			{ id: "t2-android-assembly", title: "T2 Android Assembly" },
			{ id: "t2-dark-entity-containment", title: "T2 Dark Entity Containment" },
			{ id: "t2-teleportation-lab", title: "T2 Teleportation Lab" },
			{ id: "t2-sublevel-10", title: "T2 Sublevel 10" },
			{ id: "t3-dark-aether-elements-vault-1", title: "T3 Dark Aether Elements Vault 1" },
			{ id: "t3-dark-aether-elements-vault-2", title: "T3 Dark Aether Elements Vault 2" },
			{ id: "t3-rooftop", title: "T3 Rooftop" },
		],
		load: () => import("../../../src/map-configs/reckoning"),
	},
	// Only the base layer, the one with an 8192 px original. The other three go away.
	"ashes-of-the-damned": {
		title: "Ashes of the Damned",
		layers: [{ id: "main", title: "Main" }],
		load: () => import("../../../src/map-configs/ashes-of-the-damned"),
	},
	"citadelle-des-morts": {
		title: "Citadelle des Morts",
		layers: [
			{ id: "main", title: "Main" },
			{ id: "underground", title: "Underground" },
		],
		load: () => import("../../../src/map-configs/citadelle-des-morts"),
	},
	"liberty-falls": {
		title: "Liberty Falls",
		layers: [{ id: "main", title: "Main" }],
		load: () => import("../../../src/map-configs/liberty-falls"),
	},
	"the-tomb": {
		title: "The Tomb",
		layers: [
			{ id: "main", title: "Main" },
			{ id: "dark-aether-nexus", title: "Dark Aether Nexus" },
		],
		load: () => import("../../../src/map-configs/the-tomb"),
	},
	kowakujo: {
		title: "Kowakujo",
		layers: [{ id: "main", title: "Main" }],
		load: () => import("../../../src/map-configs/kowakujo"),
	},
	"shattered-veil": {
		title: "Shattered Veil",
		layers: [
			{ id: "main", title: "Main" },
			{ id: "underground", title: "Underground" },
			{ id: "boss-arena", title: "Boss Arena" },
		],
		load: () => import("../../../src/map-configs/shattered-veil"),
	},
	"paradox-junction": {
		title: "Paradox Junction",
		layers: [
			{ id: "destroyed", title: "Destroyed" },
			{ id: "normal", title: "Normal" },
			{ id: "boss-arena", title: "Boss Arena" },
		],
		load: () => import("../../../src/map-configs/paradox-junction"),
	},
	"rex-infernus": {
		title: "Rex Infernus",
		layers: [{ id: "main", title: "Main" }],
		load: () => import("../../../src/map-configs/rex-infernus"),
	},
	totenreich: {
		title: "Totenreich",
		layers: [
			{ id: "main", title: "Main" },
			{ id: "boss-fight-arena", title: "Boss Fight Arena" },
		],
		load: () => import("../../../src/map-configs/totenreich"),
	},
} satisfies Record<MapId, MapEntry>

/** A map's first layer has the map's own URL. Every other layer adds its id. */
export interface LayerRef {
	readonly mapId: MapId
	readonly layerId: string
}

export const allLayers = (mapId: MapId): ReadonlyArray<LayerRef> =>
	Arr.map(maps[mapId].layers, layer => ({ mapId, layerId: layer.id }))

export const isFirstLayer = ({ mapId, layerId }: LayerRef): boolean =>
	maps[mapId].layers[0]?.id === layerId

/** The map's layer with this id, or its first layer without one. */
export const findLayer = (mapId: MapId, layerId?: string): Option.Option<LayerRef> =>
	Arr.findFirst(allLayers(mapId), ref => layerId === undefined || ref.layerId === layerId)

export const layerTitle = ({ mapId, layerId }: LayerRef): string =>
	Arr.findFirst(maps[mapId].layers, layer => layer.id === layerId).pipe(
		Option.match({ onNone: () => layerId, onSome: layer => layer.title }),
	)

const loaded = new Map<MapId, MapConfig>()

/** Keeps a map's config for `layerOf`, with only the layers listed above. */
export const registerMap = (mapId: MapId, { config }: ConfigModule): MapConfig => {
	const listed = new Set(Arr.map(maps[mapId].layers, layer => layer.id))
	const kept = { ...config, layers: Arr.filter(config.layers, layer => listed.has(layer.id)) }

	loaded.set(mapId, kept)

	return kept
}

/** Loads a map's markers, which `layerOf` then reads. A map page renders only after this. */
export const loadMap = async (mapId: MapId): Promise<MapConfig> =>
	loaded.get(mapId) ?? registerMap(mapId, await maps[mapId].load())

/** Only for refs from `findLayer` or `allLayers`, on a map `loadMap` has loaded. */
export const layerOf = ({ mapId, layerId }: LayerRef): MapConfigLayer => {
	const config = loaded.get(mapId)

	if (config === undefined) throw new Error(`${mapId} isn't loaded yet`)

	return Option.getOrThrowWith(
		Arr.findFirst(config.layers, layer => layer.id === layerId),
		() => new Error(`No layer ${layerId} in ${mapId}`),
	)
}
