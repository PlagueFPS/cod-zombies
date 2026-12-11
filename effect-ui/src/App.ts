import { Array as Arr, Option, Predicate, Record as Rec, Schema } from "effect"
import { Component, Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { MapPage } from "./map/MapPage"
import { MapId, loadMap, maps } from "./map/maps"
import { AppRoute, layerOfRoute } from "./routes"

const notFound = <M>(h: Html.H<M>) => h.main.children(h.h1("Not found"))

const homePage = <M>(h: Html.H<M>) =>
	h.main.class("mx-auto max-w-prose p-8").children(
		h.h1.class("mb-4 text-2xl font-extrabold").children("Interactive maps"),
		h.ul.children(
			...Arr.map(MapId.literals, mapId =>
				h.li.children(
					h.a
						.class("underline")
						.attr("href", AppRoute.Map.href({ params: { mapId } }))
						.children(maps[mapId].title),
				),
			),
		),
	)

// One per map, so each page loads its own markers only. The page's code is shared.
const mapPages = Rec.map(maps, (_, mapId) =>
	Component.lazy("MapPage", () => loadMap(mapId).then(() => MapPage)),
)

// The guide's Markdown, data and components load with the guide only.
const GuidePage = Component.lazy("GuidePage", () =>
	import("./guides/GuidePage").then(m => m.GuidePage),
)

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } })

export const App = Html.component({
	name: "App",
	props: Schema.Struct({ route: AppRoute }),
	model: AppRoute,
	message: AppMessage,
}).make({
	init: $ => $.props.route,
	update: { ChangedRoute: (_, { route }) => route },
	subscriptions: ({ model }) => [
		Router.subscription(AppRoute, model, route => AppMessage.ChangedRoute({ route })),
	],
	head: ({ model }) => [
		Head.titleTemplate(title => `${title} | COD Zombies`),
		// A map page sets its own title, which wins over this one and goes through the template.
		Head.title(
			Predicate.isTagged(model, "Home") || Predicate.isTagged(model, "Guide")
				? "Interactive Maps | COD Zombies"
				: "Not found | COD Zombies",
		),
		HtmlHead.lang("en"),
	],
	view: (h, route) =>
		Option.match(layerOfRoute(route), {
			onNone: () =>
				Predicate.isTagged(route, "Home")
					? homePage(h)
					: Predicate.isTagged(route, "Guide")
						? GuidePage(h, {
								key: "guide",
								props: {},
								fallback: result =>
									h.main.children(
										h.p(
											Predicate.isTagged(result, "Failure")
												? "The guide couldn't load."
												: "Loading the guide…",
										),
									),
							})
						: notFound(h),
			onSome: ref =>
				AppRoute.guards.Map(route) || AppRoute.guards.MapLayer(route)
					? mapPages[ref.mapId](h, {
							key: AppRoute.printPath(route),
							props: { route, layerId: ref.layerId },
							fallback: result =>
								h.main.children(
									h.p(
										Predicate.isTagged(result, "Failure")
											? "The map couldn't load."
											: "Loading the map…",
									),
								),
						})
					: notFound(h),
		}),
})
