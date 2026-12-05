import { Option } from "effect"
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
			: AppRoute.match(route, {
					Home: () => 200,
					Map: route => (Option.isSome(layerOfRoute(route)) ? 200 : 404),
					MapLayer: route => (Option.isSome(layerOfRoute(route)) ? 200 : 404),
					NotFound: () => 404,
				}),
})

export const prerender = [
	AppRoute.Home.href(),
	...MapId.literals.flatMap(mapId => allLayers(mapId).map(layerHref)),
]
