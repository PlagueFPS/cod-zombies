import { Schema } from "effect"
import { Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { LayerId, MapPage, isLayerId, layerTitle } from "./map/MapPage"
import { AppRoute } from "./routes"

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
				...LayerId.literals.map(mapId =>
					h.li.children(
						h.a
							.class("underline")
							.attr("href", AppRoute.Map.href({ params: { mapId } }))
							.children(layerTitle(mapId)),
					),
				),
			),
		),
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
	head: () => [Head.titleTemplate(title => `${title} | COD Zombies`), HtmlHead.lang("en")],
	view: (h, { route }) =>
		AppRoute.match(route, {
			Home: () => HomePage(h, { key: "home" }),
			Map: route =>
				isLayerId(route.params.mapId)
					? MapPage(h, { key: AppRoute.printPath(route), props: { layerId: route.params.mapId } })
					: notFound(h),
			NotFound: () => notFound(h),
		}),
})
