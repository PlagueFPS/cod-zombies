import { Array as Arr, Option, Predicate, Schema } from "effect"
import { Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { MapPage } from "./map/MapPage"
import { MapId, maps } from "./map/maps"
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
			Predicate.isTagged(model, "Home")
				? "Interactive Maps | COD Zombies"
				: "Not found | COD Zombies",
		),
		HtmlHead.lang("en"),
	],
	view: (h, route) =>
		Option.match(layerOfRoute(route), {
			onNone: () => (Predicate.isTagged(route, "Home") ? homePage(h) : notFound(h)),
			onSome: ref =>
				AppRoute.guards.Map(route) || AppRoute.guards.MapLayer(route)
					? MapPage(h, { key: AppRoute.printPath(route), props: { route, layerId: ref.layerId } })
					: notFound(h),
		}),
})
