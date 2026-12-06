import { Option, Schema } from "effect"
import { Route } from "effect/ui"
import { findLayer, isFirstLayer, type LayerRef } from "./map/maps"

export const AppRoute = Route.union({
	Home: Route.make("/"),
	Map: Route.make("/maps/:mapId", { params: { mapId: Schema.String } }),
	MapLayer: Route.make("/maps/:mapId/:layerId", {
		params: { mapId: Schema.String, layerId: Schema.String },
	}),
	NotFound: Route.make("/*"),
})

export const layerHref = (ref: LayerRef): string =>
	isFirstLayer(ref)
		? AppRoute.Map.href({ params: { mapId: ref.mapId } })
		: AppRoute.MapLayer.href({ params: ref })

/** The map layer a route shows, if the route is a map page and the layer exists. */
export const layerOfRoute = (route: typeof AppRoute.Type): Option.Option<LayerRef> =>
	AppRoute.match(route, {
		Home: () => Option.none(),
		Map: ({ params }) => findLayer(params.mapId),
		// The first layer lives at the map's own URL only.
		MapLayer: ({ params }) =>
			findLayer(params.mapId, params.layerId).pipe(Option.filter(ref => !isFirstLayer(ref))),
		NotFound: () => Option.none(),
	})
