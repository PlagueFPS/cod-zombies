import "./styles.css"
import { Effect, Layer } from "effect"
import { Router } from "effect/ui"
import { BrowserRouter, HtmlHydrate } from "effect/ui/html"
import { App } from "./App"
import { AppRoute } from "./routes"

const container = document.getElementById("app")!

const state = JSON.parse(document.getElementById("state")!.textContent!)

HtmlHydrate.hydrate(App, Router.props(AppRoute), container, state).pipe(
	Layer.provide(BrowserRouter.layer({ routes: AppRoute })),
	Layer.launch,
	Effect.runFork,
)
