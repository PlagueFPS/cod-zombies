import { Context, Effect, Layer } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { Router } from "effect/ui"
import { HtmlLocator, HtmlPlay, TestGlobalEvents, TestMediaQueries } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { App } from "@/App"
import { WIDE } from "@/pages/map"
import { AppRoute } from "@/routes"

/** Opens the whole site at an address, in memory, on a screen wide enough for the map's sidebar. */
export const openApp = Effect.fnUntraced(function* (url: string) {
	const context = yield* Layer.build(
		Layer.mergeAll(
			Router.memory({ routes: AppRoute, url }),
			AtomRegistry.layer,
			TestGlobalEvents.layer,
			TestMediaQueries.layer,
		).pipe(Layer.provideMerge(TestHost.layer())),
	)

	Context.get(context, TestMediaQueries.TestMediaQueries).set(WIDE, true)

	const play = yield* HtmlPlay.make(App, Router.props(AppRoute)).pipe(Effect.provide(context))
	const router = Context.get(context, Router.Router)

	return { play, address: () => decodeURIComponent(String(router.location().url)) }
})

export const button = (name: string | RegExp) => HtmlLocator.role("button", { name })

export const heading = (name: string) => HtmlLocator.role("heading", { name })

export const option = (name: string | RegExp) => HtmlLocator.role("option", { name })

export const toggle = (name: string) => HtmlLocator.role("switch", { name })
