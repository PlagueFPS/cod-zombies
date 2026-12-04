import { Schema } from "effect"
import { Head, Router, UiSchema } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { MapPage, isLayerId } from "./map/MapPage"
import { AppRoute } from "./routes"

const notFound = <M>(h: Html.H<M>) => h.main.children(h.h1("Not found"))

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
			Map: route =>
				isLayerId(route.params.mapId)
					? MapPage(h, { key: AppRoute.printPath(route), props: { layerId: route.params.mapId } })
					: notFound(h),
			NotFound: () => notFound(h),
		}),
})
