import { Option, Predicate, Schema } from "effect"
import { Route } from "effect/ui"
import { FilterIds, type FilterSearch } from "./map/filters"
import { MapId, findLayer, isFirstLayer, type LayerRef } from "./map/maps"

/** The marker filters, which every map page keeps in its URL so a link shows the same markers. */
const filters = { include: FilterIds, exclude: FilterIds }

// A `mapId` that isn't a map fails to decode, so the path falls through to `NotFound`.
export const AppRoute = Route.union({
	Home: Route.make("/"),
	Map: Route.make("/maps/:mapId", { params: { mapId: MapId }, search: filters }),
	MapLayer: Route.make("/maps/:mapId/:layerId", {
		params: { mapId: MapId, layerId: Schema.String },
		search: filters,
	}),
	// The spike's one guide, the most demanding on the site.
	Guide: Route.make("/main-quests/:gameId/:mapId", {
		params: { gameId: Schema.Literal("black-ops-4"), mapId: Schema.Literal("dead-of-the-night") },
	}),
	NotFound: Route.make("/*"),
})

/** The routes of a map page, which writes its filters with `Router.patchSearch`. */
export const MapRoute = AppRoute.subset(["Map", "MapLayer"])

export type MapRoute = typeof MapRoute.Type

/** A layer's URL. Its filters default to none, and switching layers passes the current ones. */
export const layerHref = (ref: LayerRef, search: FilterSearch = {}): string =>
	isFirstLayer(ref)
		? AppRoute.Map.href({ params: { mapId: ref.mapId }, search })
		: AppRoute.MapLayer.href({ params: ref, search })

/** The map layer a route shows, if the route is a map page and the layer exists. */
export const layerOfRoute = (route: typeof AppRoute.Type): Option.Option<LayerRef> =>
	AppRoute.match(route, {
		Home: () => Option.none(),
		Map: ({ params }) => findLayer(params.mapId),
		// The first layer lives at the map's own URL only.
		MapLayer: ({ params }) =>
			findLayer(params.mapId, params.layerId).pipe(Option.filter(ref => !isFirstLayer(ref))),
		Guide: () => Option.none(),
		NotFound: () => Option.none(),
	})

/** Whether a route is a page, rather than one that answers 404. */
export const isPage = (route: typeof AppRoute.Type): boolean =>
	Predicate.isTagged(route, "Home") ||
	Predicate.isTagged(route, "Guide") ||
	Option.isSome(layerOfRoute(route))

/**
 * Where an old link to a layer, such as `/maps/terminus?layer=underground`, lives now. Layers
 * moved into the path and base layers were renamed, so a layer that no longer exists goes to the
 * map's own URL. Filters carry over.
 */
export const oldLayerLink = (url: URL): Option.Option<string> => {
	const layerId = url.searchParams.get("layer")

	if (layerId === null) return Option.none()

	return AppRoute.parse(url.pathname + url.search).pipe(
		Option.filter(AppRoute.guards.Map),
		Option.flatMap(({ params, search }) =>
			findLayer(params.mapId, layerId).pipe(
				Option.orElse(() => findLayer(params.mapId)),
				Option.map(ref => layerHref(ref, search)),
			),
		),
	)
}
