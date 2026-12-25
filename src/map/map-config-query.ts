import type { MapConfig } from "@/data/interactive-map"
import { Effect, Option, Record as Rec, Schema } from "effect"
import { Query } from "effect/ui"
import { MAP_CONFIGS, type MapConfigLoader } from "@/data/map-configs"
import { onDemand } from "@/utils/on-demand"

const loaderOf = Rec.get<string, MapConfigLoader>

/** Whether an interactive map has this id, even one whose page isn't out yet. */
export const isMapId = (mapId: string) => Option.isSome(loaderOf(MAP_CONFIGS, mapId))

/** The layers and markers of every map, by the map's id. */
export const mapConfigs = onDemand<MapConfig>(mapId =>
	loaderOf(MAP_CONFIGS, mapId)
		.pipe(Option.getOrThrowWith(() => new Error(`There is no map ${mapId}`)))()
		.then(({ config }) => config),
)

/** The config of the map a page shows. One that doesn't load fails the page, which offers a retry. */
export class MapConfigQuery extends Query.Service<MapConfigQuery>()("map/MapConfigQuery", {
	args: { mapId: Schema.String },
	success: mapConfigs.schema,
	staleTime: "Infinity",
}) {}

export const mapConfigQueryLayer = MapConfigQuery.toLayer(({ mapId }) =>
	Effect.promise(() => mapConfigs.load(mapId)),
)
