import { layerHttp } from "effect/ui/html/HtmlServerHttp"
import { document } from "virtual:effect/ui/document"
import { App } from "./App"
import { LayerId, isLayerId } from "./map/MapPage"
import { AppRoute } from "./routes"

export default layerHttp(App, {
	routes: AppRoute,
	document,
	status: (route, rendered) =>
		rendered.failures.length > 0
			? 500
			: AppRoute.match(route, {
					Home: () => 200,
					Map: ({ params }) => (isLayerId(params.mapId) ? 200 : 404),
					NotFound: () => 404,
				}),
})

export const prerender = [
	AppRoute.Home.href(),
	...LayerId.literals.map(mapId => AppRoute.Map.href({ params: { mapId } })),
]
