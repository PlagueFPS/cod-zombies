import type { Sharpen } from "./map/sharpen"
import { Option, Schema } from "effect"
import { Route } from "effect/ui"
import { findLayer, isFirstLayer, type LayerRef } from "./map/maps"

/**
 * The strategies under trial, each served under its own path prefix, so each
 * prerenders to its own file. `swap` is the default and has no prefix.
 */
const TrialSharpen = Schema.Literals(["gated", "tiles"])

export const AppRoute = Route.union({
	Home: Route.make("/"),
	Map: Route.make("/maps/:mapId", { params: { mapId: Schema.String } }),
	MapLayer: Route.make("/maps/:mapId/:layerId", {
		params: { mapId: Schema.String, layerId: Schema.String },
	}),
	TrialMap: Route.make("/:sharpen/maps/:mapId", {
		params: { sharpen: TrialSharpen, mapId: Schema.String },
	}),
	TrialMapLayer: Route.make("/:sharpen/maps/:mapId/:layerId", {
		params: { sharpen: TrialSharpen, mapId: Schema.String, layerId: Schema.String },
	}),
	NotFound: Route.make("/*"),
})

export const layerHref = (ref: LayerRef, sharpen: Sharpen = "swap"): string => {
	if (sharpen === "swap")
		return isFirstLayer(ref)
			? AppRoute.Map.href({ params: { mapId: ref.mapId } })
			: AppRoute.MapLayer.href({ params: ref })

	return isFirstLayer(ref)
		? AppRoute.TrialMap.href({ params: { sharpen, mapId: ref.mapId } })
		: AppRoute.TrialMapLayer.href({ params: { sharpen, ...ref } })
}

export interface MapRoute {
	readonly ref: LayerRef
	readonly sharpen: Sharpen
}

// The first layer lives at the map's own URL only.
const notFirst = (ref: LayerRef) => !isFirstLayer(ref)

const withSharpen =
	(sharpen: Sharpen) =>
	(ref: LayerRef): MapRoute => ({ ref, sharpen })

/** The map layer and strategy a route shows, if it is a map page and the layer exists. */
export const mapOfRoute = (route: typeof AppRoute.Type): Option.Option<MapRoute> =>
	AppRoute.match(route, {
		Home: () => Option.none(),
		Map: ({ params }) => findLayer(params.mapId).pipe(Option.map(withSharpen("swap"))),
		MapLayer: ({ params }) =>
			findLayer(params.mapId, params.layerId).pipe(
				Option.filter(notFirst),
				Option.map(withSharpen("swap")),
			),
		TrialMap: ({ params }) => findLayer(params.mapId).pipe(Option.map(withSharpen(params.sharpen))),
		TrialMapLayer: ({ params }) =>
			findLayer(params.mapId, params.layerId).pipe(
				Option.filter(notFirst),
				Option.map(withSharpen(params.sharpen)),
			),
		NotFound: () => Option.none(),
	})
