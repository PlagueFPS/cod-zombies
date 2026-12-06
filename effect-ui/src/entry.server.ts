import { Option, Predicate } from "effect"
import { layerHttp } from "effect/ui/html/HtmlServerHttp"
import { document } from "virtual:effect/ui/document"
import { App } from "./App"
import { MapId, allLayers } from "./map/maps"
import { Sharpen } from "./map/sharpen"
import { AppRoute, layerHref, mapOfRoute } from "./routes"

export default layerHttp(App, {
	routes: AppRoute,
	document,
	status: (route, rendered) =>
		rendered.failures.length > 0
			? 500
			: Predicate.isTagged(route, "Home") || Option.isSome(mapOfRoute(route))
				? 200
				: 404,
})

export const prerender = [
	AppRoute.Home.href(),
	...MapId.literals.flatMap(mapId =>
		allLayers(mapId).flatMap(ref => Sharpen.literals.map(sharpen => layerHref(ref, sharpen))),
	),
]
