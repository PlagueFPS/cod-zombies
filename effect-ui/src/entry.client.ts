import "./styles.css"
import { Effect, Layer, Schema } from "effect"
import { Router } from "effect/ui"
import { BrowserRouter, HtmlHydrate } from "effect/ui/html"
import { App } from "./App"
import { AppRoute } from "./routes"

// The server writes the render state as JSON into `#state`.
const decodeState = Schema.decodeUnknownEffect(
	Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)),
)

Effect.gen(function* () {
	const container = document.getElementById("app")

	if (container === null) return yield* Effect.die(new Error("No #app to hydrate"))
	const state = yield* decodeState(document.getElementById("state")?.textContent ?? "")

	return yield* HtmlHydrate.hydrate(App, Router.props(AppRoute), container, state).pipe(
		Layer.provide(BrowserRouter.layer({ routes: AppRoute })),
		Layer.launch,
	)
}).pipe(Effect.tapCause(Effect.logError), Effect.runFork)
