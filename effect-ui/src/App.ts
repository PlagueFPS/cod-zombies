import { Option, Schema } from "effect"
import { Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { MapPage } from "./map/MapPage"
import { MapId, allLayers, maps } from "./map/maps"
import { AppRoute, layerHref, layerOfRoute } from "./routes"

const notFound = <M>(h: Html.H<M>) => h.main.children(h.h1("Not found"))

const HomePage = Html.component({
	name: "HomePage",
	model: Schema.Struct({}),
	message: UiSchema.TaggedEnum({}),
}).make({
	init: () => ({}),
	update: {},
	head: () => [Head.title("Interactive Maps")],
	view: h =>
		h.main.class("mx-auto max-w-prose p-8").children(
			h.h1.class("mb-4 text-2xl font-extrabold").children("Interactive maps"),
			h.ul.children(
				...MapId.literals.map(mapId =>
					h.li.children(
						h.a
							.class("underline")
							.attr("href", layerHref(allLayers(mapId)[0]!))
							.children(maps[mapId].title),
					),
				),
			),
		),
})

const mapPage = <M>(h: Html.H<M>, route: typeof AppRoute.Type) =>
	Option.match(layerOfRoute(route), {
		onNone: () => notFound(h),
		onSome: ref => MapPage(h, { key: AppRoute.printPath(route), props: ref }),
	})

const AppMessage = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute } })

export const App = Html.component({
	name: "App",
	props: Schema.Struct({ route: AppRoute }),
	model: Schema.Struct({ route: AppRoute }),
	message: AppMessage,
}).make({
	init: $ => ({ route: $.props.route }),
	update: { ChangedRoute: (_, { route }) => ({ route }) },
	subscriptions: ({ model }) => [
		Router.subscription(AppRoute, model.route, route => AppMessage.ChangedRoute({ route })),
	],
	head: () => [
		Head.titleTemplate(title => `${title} | COD Zombies`),
		// Used only when no page below sets a title, as on a 404. The template doesn't apply.
		Head.title("Not found | COD Zombies"),
		HtmlHead.lang("en"),
	],
	view: (h, { route }) =>
		AppRoute.match(route, {
			Home: () => HomePage(h, { key: "home" }),
			Map: route => mapPage(h, route),
			MapLayer: route => mapPage(h, route),
			NotFound: () => notFound(h),
		}),
})
