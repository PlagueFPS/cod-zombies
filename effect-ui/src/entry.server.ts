import { Predicate } from "effect"
import { layerHttp } from "effect/ui/html/HtmlServerHttp"
import { document } from "virtual:effect/ui/document"
import { App } from "./App"
import { isLayerId } from "./map/MapPage"
import { AppRoute } from "./routes"

export default layerHttp(App, {
	routes: AppRoute,
	document,
	status: (route, rendered) =>
		rendered.failures.length > 0
			? 500
			: Predicate.isTagged(route, "NotFound") || !isLayerId(route.params.mapId)
				? 404
				: 200,
})

export const prerender = [AppRoute.Map.href({ params: { mapId: "terminus" } })]
