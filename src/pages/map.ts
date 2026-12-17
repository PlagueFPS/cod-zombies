import type { MapConfig } from "@/data/interactive-map"
import { cn } from "cn"
import { Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Html, HtmlHead } from "effect/ui/html"
import { Footer } from "@/components/layout/footer"
import { NotFound } from "@/components/layout/not-found"
import { findInteractiveMap, findInteractiveMapLayer } from "@/data/interactive-map"
import { MapConfigQuery, isMapId } from "@/map/map-config-query"
import { MapRoute } from "@/map/toggle-filter"
import { MapScreen } from "@/map/ui/map-screen"
import { Lookup } from "@/routing/lookup"
import { notFoundHead, pageHead } from "@/seo"
import { capitalize } from "@/utils/format"

/** What is behind the address, or null while the map's layers load. */
const find = ({ params, search }: MapRoute, config: AsyncResult.AsyncResult<MapConfig>) => {
	if (!Lookup.$is("Found")(findInteractiveMap(params))) return Lookup.Missing()

	return AsyncResult.isSuccess(config)
		? findInteractiveMapLayer(config.value, { ...params, layerId: search.layer })
		: null
}

/** The page of any interactive map. It loads the markers of its own map only. */
export const MapPage = Html.component({
	name: "MapPage",
	props: Schema.Struct({ route: MapRoute }),
	model: Schema.Null,
	message: Schema.Never,
	// The app's placeholder, which it also shows while the page's own code loads.
	slots: ["loading"],
	queries: {
		config: {
			query: MapConfigQuery,
			args: ({ props: { route } }) =>
				Lookup.$is("Found")(findInteractiveMap(route.params)) ? route.params : undefined,
		},
	},
}).make({
	init: () => null,
	update: $ => $.model,
	head: ({ props, queries }) => {
		const found = find(props.route, queries.config)

		if (found === null) return []

		return Lookup.$is("Found")(found)
			? [
					...pageHead({
						title: `${found.value.map.title} Interactive Map`,
						description: found.value.map.description,
						path: `/maps/${found.value.map.id}`,
						image: found.value.map.image,
					}),
					HtmlHead.meta({ property: "og:image:width", content: "640" }),
					HtmlHead.meta({ property: "og:image:height", content: "360" }),
				]
			: notFoundHead()
	},
	view: h => {
		const { route } = h.props
		const { mapId } = route.params
		const { config } = h.queries
		const found = find(route, config)

		if (found === null) return h.slots.loading

		if (Lookup.$is("Found")(found) && AsyncResult.isSuccess(config))
			return MapScreen(h, {
				props: { title: found.value.map.title, route, config: config.value },
			})

		const notFound = NotFound(h, {
			resource: "Map",
			name: mapId,
			trail: [
				{ href: "/maps", title: "Maps" },
				{ href: `/maps/${mapId}`, title: capitalize(mapId) },
			],
		})

		// A known map has the whole screen, even for a layer it doesn't have. So the footer, which the
		// app leaves out there, comes with the message.
		return isMapId(mapId)
			? h.div.class(cn("absolute inset-0 overflow-y-auto pt-10")).children(notFound, Footer(h))
			: notFound
	},
})
