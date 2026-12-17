import type { GameKey } from "@/data/games"
import type { MapMarker, MarkerCategory } from "@/data/map-configs/markers"
import type { LayerTiles } from "@/map/tiles"
import type { ContentState } from "@/types/data"
import type { PreviewsImagePath } from "@/types/generated/image-paths.gen"
import { Data, Effect, Option, Record as Rec, Schema, Array as Arr } from "effect"
import { MAP_CONFIGS, type MapConfigLoader } from "@/data/map-configs"
import { compareMapReleaseDescending, getMapByKey } from "@/data/maps"
import { type RegistryKeyInput, registryGet, uniqueMap } from "@/data/registry-helpers"
import { findLayer } from "@/map/markers"
import { Lookup } from "@/routing/lookup"
import { isComingSoon, resolveNewContentState } from "@/utils/content-state"
import { nowMillis } from "@/utils/system-time"

class ConfigNotFoundError extends Schema.TaggedError<
	ConfigNotFoundError,
	{ readonly brand: unique symbol }
>()("ConfigNotFoundError", {
	cause: Schema.Defect(),
}) {}

/** Union type of all available interactive map IDs */
export type InteractiveMapKey = Parameters<(typeof INTERACTIVE_MAPS)["get"]>[0]

export interface InteractiveMap {
	/** Internal tag to discriminate against for type-narrowing */
	readonly _tag: "InteractiveMap"
	/** The unique identifier of the interactive map */
	readonly id: string
	/** The title of the interactive map */
	readonly title: string
	/** The state of the interactive map. A stored value of `"New"` is time-limited after `publishedDate` (see `resolveNewContentState`). */
	readonly state: Option.Option<ContentState>
	/**
	 * Calendar day this interactive map became public on the site as an ISO 8601 date-only string (`YYYY-MM-DD`).
	 */
	readonly publishedDate: string
	/** The image of the interactive map */
	readonly image: PreviewsImagePath
	/** The game the interactive map is from */
	readonly game: GameKey
	/** The description of the interactive map */
	readonly description: string
}

export interface MapConfigLayer {
	/** The unique identifier of the map config layer */
	readonly id: string
	/** Ids it had in links shared before it was renamed */
	readonly formerIds?: ReadonlyArray<string>
	/** The title of the map config layer */
	readonly title: string
	/** The tiles its image is drawn from */
	readonly tiles: LayerTiles
	/** The markers of the map config layer */
	readonly markers: MapMarker[]
}

export interface MapConfig {
	/** The layers of the map config */
	readonly layers: readonly [MapConfigLayer, ...MapConfigLayer[]]
}

/**
 * Gets the interactive map configuration for a given map key.
 */
export const getInteractiveMapConfig = Effect.fn("getInteractiveMapConfig")(function* (
	key: RegistryKeyInput<InteractiveMapKey>,
) {
	const load = Rec.get<string, MapConfigLoader>(MAP_CONFIGS, key)

	if (Option.isNone(load)) {
		return yield* ConfigNotFoundError.make({ cause: `Missing map config: ${key}` })
	}

	const { config } = yield* Effect.tryPromise({
		try: load.value,
		catch: cause => ConfigNotFoundError.make({ cause }),
	})

	return config
})

/** Marker categories in the order the map sidebar lists them. Ties in a summary keep this order. */
const MARKER_CATEGORIES: readonly MarkerCategory[] = [
	"general",
	"equipment",
	"upgrades",
	"objectives",
	"transportation",
	"intel",
]

export interface InteractiveMapCategoryCount {
	readonly category: MarkerCategory
	readonly count: number
}

/** What a listing card shows about a map's contents. */
export interface InteractiveMapSummary {
	/** The number of layers in the map */
	readonly layers: number
	/** The number of marker locations across every layer, not counting area name labels */
	readonly markers: number
	/** Marker locations per category, largest first. Categories with no markers are left out. */
	readonly categories: readonly InteractiveMapCategoryCount[]
}

/**
 * Counts a map config's layers and marker locations for its listing card.
 * Area name labels are text on the map, not markers, so they are not counted.
 */
export function summarizeMapConfig(config: MapConfig): InteractiveMapSummary {
	const markers = Arr.filter(
		Arr.flatMap(config.layers, layer => layer.markers),
		marker => marker.type !== "label",
	)

	const countIn = (list: readonly MapMarker[]) =>
		Arr.reduce(list, 0, (total, marker) => total + marker.locations.length)

	const categories = Arr.filter(
		Arr.map(MARKER_CATEGORIES, category => ({
			category,
			count: countIn(Arr.filter(markers, marker => marker.category === category)),
		})),
		({ count }) => count > 0,
	)

	return {
		layers: config.layers.length,
		markers: countIn(markers),
		// `Array.prototype.sort` is stable, so equal counts keep the sidebar order.
		categories: [...categories].sort((a, b) => b.count - a.count),
	}
}

function withResolvedInteractiveMapState(map: InteractiveMap): InteractiveMap {
	const nowMs = nowMillis()

	return {
		...map,
		state: resolveNewContentState(map.state, map.publishedDate, nowMs),
	}
}

/**
 * Gets an interactive map by its key.
 */
export const getInteractiveMapByKey = (key: RegistryKeyInput<InteractiveMapKey>) =>
	registryGet(INTERACTIVE_MAPS, key).pipe(Option.map(withResolvedInteractiveMapState))

/** Finds the interactive map behind an address. */
export const findInteractiveMap = ({ mapId }: { readonly mapId: string }): Lookup<InteractiveMap> =>
	getInteractiveMapByKey(mapId).pipe(
		Option.filter(map => !isComingSoon(map.state)),
		Option.match({
			onNone: () => Lookup.Missing(),
			onSome: value => Lookup.Found({ value }),
		}),
	)

/** A map's page, showing one of its layers. */
export interface InteractiveMapLayer {
	readonly map: InteractiveMap
	readonly layer: MapConfigLayer
}

/** Finds the interactive map behind an address that may name one of its layers. */
export const findInteractiveMapLayer = (
	{ layers }: MapConfig,
	{ mapId, layerId }: { readonly mapId: string; readonly layerId: string | undefined },
): Lookup<InteractiveMapLayer> => {
	const map = findInteractiveMap({ mapId })
	const layer = findLayer(layers, layerId)

	return Lookup.$is("Found")(map) && Option.isSome(layer)
		? Lookup.Found({ value: { map: map.value, layer: layer.value } })
		: Lookup.Missing()
}

/**
 * Gets a list of all interactive maps in the registry sorted by release date descending
 */
export const getInteractiveMaps = () =>
	Arr.map([...INTERACTIVE_MAPS.values()], withResolvedInteractiveMapState).sort((a, b) => {
		const mapA = getMapByKey(a.id).pipe(Option.getOrThrow)
		const mapB = getMapByKey(b.id).pipe(Option.getOrThrow)

		return compareMapReleaseDescending(mapA, mapB).pipe(Option.getOrElse(() => 0))
	})

class InteractiveMapRecord extends Data.TaggedClass("InteractiveMap")<
	Omit<InteractiveMap, "_tag">
> {}

const makeMapEntry = <T extends string>(
	identifier: T,
	map: Omit<InteractiveMap, "_tag" | "id">,
): [T, InteractiveMap] => [identifier, new InteractiveMapRecord({ id: identifier, ...map })]

const INTERACTIVE_MAPS = uniqueMap([
	makeMapEntry("rex-infernus", {
		title: "Rex Infernus",
		state: Option.none(),
		publishedDate: "2026-08-30",
		image: "/previews/rex-infernus-preview.webp",
		game: "black-ops-7",
		description:
			"Explore Rex Infernus in Black Ops 7 Zombies. Find all locations for Dig Spots, Void Claw Pedestals, Perks, Weapons, Intel, and more with our interactive map.",
	}),
	makeMapEntry("kowakujo", {
		title: "Kowakujō",
		state: Option.none(),
		publishedDate: "2026-07-03",
		image: "/previews/kowakujo-preview.webp",
		game: "black-ops-7",
		description:
			"Explore Kowakujō in Black Ops 7 Zombies. Find all locations for Perks, Weapons, intel, and more with our interactive map.",
	}),
	makeMapEntry("totenreich", {
		title: "Totenreich",
		state: Option.none(),
		publishedDate: "2026-05-03",
		image: "/previews/totenreich-preview-v2.webp",
		game: "black-ops-7",
		description:
			"Explore Totenreich in Black Ops 7 Zombies. Find all locations for Fishing Spots, Perks, Weapons, intel, and more with our interactive map.",
	}),
	makeMapEntry("paradox-junction", {
		title: "Paradox Junction",
		state: Option.none(),
		publishedDate: "2026-03-26",
		image: "/previews/paradox-junction-preview-v1.webp",
		game: "black-ops-7",
		description:
			"Explore Paradox Junction in Black Ops 7 Zombies. Find all locations for Loot Cysts, Aether Crystals, Perks, Weapons, intel, and more with our interactive map.",
	}),
	makeMapEntry("astra-malorum", {
		title: "Astra Malorum",
		state: Option.none(),
		publishedDate: "2025-12-08",
		image: "/previews/astra-malorum-preview-v1.webp",
		game: "black-ops-7",
		description:
			"Explore Astra Malorum in Black Ops 7 Zombies. Find locations for all Aether Crystals, weapons, intel, and more with our interactive map.",
	}),
	makeMapEntry("ashes-of-the-damned", {
		title: "Ashes of the Damned",
		state: Option.none(),
		publishedDate: "2025-11-27",
		image: "/previews/ashes-of-the-damned-preview-v1.webp",
		game: "black-ops-7",
		description:
			"Explore Ashes of the Damned in Black Ops 7 Zombies. Find locations for all Overgrown Hoard Husks, Aether Plants, Plant Sprays, weapons, and more with our interactive map.",
	}),
	makeMapEntry("reckoning", {
		title: "Reckoning",
		state: Option.none(),
		publishedDate: "2025-08-20",
		image: "/previews/reckoning-preview-v1.webp",
		game: "black-ops-6",
		description:
			"Find all Janus Crates, Loot Bins, C.A.S.T.E.R. Turrets, Intel, and more with our Reckoning interactive map in Black Ops 6 Zombies.",
	}),
	makeMapEntry("shattered-veil", {
		title: "Shattered Veil",
		state: Option.none(),
		publishedDate: "2025-05-26",
		image: "/previews/shattered-veil-preview-v1.webp",
		game: "black-ops-6",
		description:
			"Explore Shattered Veil in BO6 Zombies. Find all Janus Crates, Aether Plants, Aether Crystals, Intel, and more with our interactive map.",
	}),
	makeMapEntry("the-tomb", {
		title: "The Tomb",
		state: Option.none(),
		publishedDate: "2025-05-29",
		image: "/previews/the-tomb-preview-v1.webp",
		game: "black-ops-6",
		description:
			"Explore The Tomb in BO6 Zombies. Find all Dark Aether Lanterns, Dig Spots, intel, and more with our interactive map.",
	}),
	makeMapEntry("citadelle-des-morts", {
		title: "Citadelle des Morts",
		state: Option.none(),
		publishedDate: "2025-05-30",
		image: "/previews/citadelle-des-morts-preview-v1.webp",
		game: "black-ops-6",
		description:
			"Explore Citadelle Des Morts in BO6 Zombies. Find all Points of Power & Oil Traps, Fast Travels, intel, and more with our interactive map.",
	}),
	makeMapEntry("terminus", {
		title: "Terminus",
		state: Option.none(),
		publishedDate: "2025-05-31",
		image: "/previews/terminus-preview-v1.webp",
		game: "black-ops-6",
		description:
			"Explore Terminus in BO6 Zombies. Find all Boat Spawns, Fishing Spots, Underwater Chests, Dig Spots, intel, and more with our interactive map.",
	}),
	makeMapEntry("liberty-falls", {
		title: "Liberty Falls",
		state: Option.none(),
		publishedDate: "2025-05-31",
		image: "/previews/liberty-falls-preview-v1.webp",
		game: "black-ops-6",
		description:
			"Explore Liberty Falls in Black Ops 6 Zombies. Find all perks, Pack-a-Punch, Mystery Box, wall buys, intel, and more with our interactive map.",
	}),
])
