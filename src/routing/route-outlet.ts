import { Schema } from "effect"
import { Command, type Component, Router, UiSchema } from "effect/ui"
import { AppRoute } from "@/routes"
import { needsNewDocument, ReloadDocument } from "@/routing/missing-code"

// How the app moves between routes: the page on screen stays until the next one has loaded.

const Props = Schema.Struct({ route: AppRoute })

const Model = Schema.Struct({
	route: AppRoute,
	/** The page being loaded, while `route` still shows. */
	next: Schema.NullOr(AppRoute),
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
	}),
	update: {
		RequestedRoute: ($: Step, { route }: { readonly route: AppRoute }) =>
			$.evolve({ next: route }).run(
				Router.awaitPrefetch(AppRoute, route, { timeout: PATIENCE }).pipe(
					Command.map(() => Message.LoadedRoute({ route })),
				),
			),
		// A page that loads after the reader asked for another one is no longer wanted.
		LoadedRoute: ($: Step, { route }: { readonly route: AppRoute }) => {
			if ($.model.next === null || AppRoute.print($.model.next) !== AppRoute.print(route))
				return $.model

			// The address is the new page's already, so a reload opens it.
			return needsNewDocument()
				? $.run(ReloadDocument.make().pipe(Command.asNoop))
				: $.evolve({ route, next: null })
		},
		RetriedPage: ($: Step) => $.run(ReloadDocument.make().pipe(Command.asNoop)),
	},
	subscriptions: ({ route, next }: Model) => [
		Router.subscription(AppRoute, next ?? route, route => Message.RequestedRoute({ route })),
		next !== null && Router.unsettled,
	],
}
