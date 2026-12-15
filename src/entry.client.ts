import { Effect, Layer, Option, Schema } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { Router } from "effect/ui"
import { BrowserRouter, HtmlHydrate } from "effect/ui/html"
import { App, loadPage } from "@/App"
import { AppRoute } from "@/routes"

// The server writes the render state as JSON into `#state`.
const decodeState = Schema.decodeUnknownEffect(
	Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)),
)

Effect.gen(function* () {
	const container = document.getElementById("app")

	if (container === null) return yield* Effect.die(new Error("No #app to hydrate"))
	const state = yield* decodeState(document.getElementById("state")?.textContent ?? "")

	const route = AppRoute.resolve(window.location.pathname + window.location.search)

	// The page's title and meta tags come with its code, and the state names its guide or map by id. Without
	// them, what the server drew would all go away and come back.
	if (Option.isSome(route)) yield* Effect.promise(() => loadPage(route.value.route))

	// Lets the browser paint and take input between running the page's code and hydrating, which
	// would otherwise make one long task.
	yield* Effect.sleep("1 millis")

	const root = yield* HtmlHydrate.hydrateEffect(App, Router.props(AppRoute), container, state)

	yield* root.adopted
	// Until now presses do nothing. The browser tests wait for this mark.
	performance.mark("hydrated")

	return yield* Effect.never
}).pipe(
	Effect.scoped,
	// A page reads shared atoms as it first draws, so their registry is ready before any page is.
	Effect.provide(Layer.merge(BrowserRouter.layer({ routes: AppRoute }), AtomRegistry.layer)),
	Effect.tapCause(Effect.logError),
	Effect.runFork,
)
