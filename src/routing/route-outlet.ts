import { Schema } from "effect"
import { Command, type Component, Router, UiSchema } from "effect/ui"
import { AppRoute } from "@/routes"

// How the app moves between routes: the page on screen stays until the next one has loaded.

const Props = Schema.Struct({ route: AppRoute })

const Model = Schema.Struct({
	route: AppRoute,
	/** The page being loaded, while `route` still shows. */
	next: Schema.NullOr(AppRoute),
	/** Counts the retries of a page that failed, as a new key draws it again. */
	attempt: Schema.Finite,
})

const Message = UiSchema.TaggedEnum({
	RequestedRoute: { route: AppRoute },
	LoadedRoute: { route: AppRoute },
	RetriedPage: {},
})

type Model = typeof Model.Type

type Message = typeof Message.Type

type Step = Component.Update<Model, Message, never, typeof Props.Type>

/** How long the current page stays while the next one loads, before its placeholder shows. */
const PATIENCE = "1 second"

export const RouteOutlet = {
	Props,
	Model,
	Message,
	init: ($: Component.Init<Model, Message, never, typeof Props.Type>): Model => ({
		route: $.props.route,
		next: null,
		attempt: 0,
	}),
	update: {
		RequestedRoute: ($: Step, { route }: { readonly route: AppRoute }) =>
			$.evolve({ next: route }).run(
				Router.awaitPrefetch(AppRoute, route, { timeout: PATIENCE }).pipe(
					Command.map(() => Message.LoadedRoute({ route })),
				),
			),
		// A page that loads after the reader asked for another one is no longer wanted.
		LoadedRoute: ($: Step, { route }: { readonly route: AppRoute }) =>
			$.model.next !== null && AppRoute.print($.model.next) === AppRoute.print(route)
				? $.evolve({ route, next: null })
				: $.model,
		RetriedPage: ($: Step) => $.evolve({ attempt: $.model.attempt + 1 }),
	},
	subscriptions: ({ route, next }: Model) => [
		Router.subscription(AppRoute, next ?? route, route => Message.RequestedRoute({ route })),
		next !== null && Router.unsettled,
	],
}
