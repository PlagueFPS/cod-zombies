import { Array as Arr } from "effect"
import { layerHttp } from "effect/ui/html/HtmlServerHttp"
import { document } from "virtual:effect/ui/document"
import * as ashesOfTheDamned from "@/map-configs/ashes-of-the-damned"
import * as astraMalorum from "@/map-configs/astra-malorum"
import * as citadelleDesMorts from "@/map-configs/citadelle-des-morts"
import * as kowakujo from "@/map-configs/kowakujo"
import * as libertyFalls from "@/map-configs/liberty-falls"
import * as paradoxJunction from "@/map-configs/paradox-junction"
import * as reckoning from "@/map-configs/reckoning"
import * as rexInfernus from "@/map-configs/rex-infernus"
import * as shatteredVeil from "@/map-configs/shattered-veil"
import * as terminus from "@/map-configs/terminus"
import * as theTomb from "@/map-configs/the-tomb"
import * as totenreich from "@/map-configs/totenreich"
import { App } from "./App"
// Loaded up front for the same reason as the maps below: the guide page is lazy in the browser.
import "./guides/GuidePage"
import { MapId, allLayers, registerMap } from "./map/maps"
import { AppRoute, isPage, layerHref } from "./routes"

// The server has every map at hand. In dev, workerd fails a request that awaits a dynamic
// import another request started, which concurrent first visits to a map would do.
const configs = {
	terminus: terminus,
	"astra-malorum": astraMalorum,
	reckoning: reckoning,
	"ashes-of-the-damned": ashesOfTheDamned,
	"citadelle-des-morts": citadelleDesMorts,
	"liberty-falls": libertyFalls,
	"the-tomb": theTomb,
	kowakujo: kowakujo,
	"shattered-veil": shatteredVeil,
	"paradox-junction": paradoxJunction,
	"rex-infernus": rexInfernus,
	totenreich: totenreich,
} satisfies Record<MapId, Parameters<typeof registerMap>[1]>

for (const mapId of MapId.literals) registerMap(mapId, configs[mapId])

export default layerHttp(App, {
	routes: AppRoute,
	document,
	status: (route, rendered) => (rendered.failures.length > 0 ? 500 : isPage(route) ? 200 : 404),
})

export const prerender = [
	AppRoute.Home.href(),
	AppRoute.Guide.href({ params: { gameId: "black-ops-4", mapId: "dead-of-the-night" } }),
	...Arr.flatMap(MapId.literals, mapId => Arr.map(allLayers(mapId), ref => layerHref(ref))),
]
