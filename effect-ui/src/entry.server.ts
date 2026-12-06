import { Array as Arr, Option, Predicate } from "effect"
import { layerHttp } from "effect/ui/html/HtmlServerHttp"
import { document } from "virtual:effect/ui/document"
import { App } from "./App"
import { MapId, allLayers } from "./map/maps"
import { AppRoute, layerHref, layerOfRoute } from "./routes"

export default layerHttp(App, {
	routes: AppRoute,
	document,
	status: (route, rendered) =>
		rendered.failures.length > 0
			? 500
			: Predicate.isTagged(route, "Home") || Option.isSome(layerOfRoute(route))
				? 200
				: 404,
})

export const prerender = [
	AppRoute.Home.href(),
	...Arr.flatMap(MapId.literals, mapId => Arr.map(allLayers(mapId), layerHref)),
]
