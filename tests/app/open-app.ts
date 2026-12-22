import { Context, Effect, Layer, Option } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { Router } from "effect/ui"
import {
	HtmlLocator,
	HtmlPlay,
	ssr,
	TestGlobalEvents,
	TestMediaQueries,
} from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { App, loadPage } from "@/App"
import { WIDE } from "@/map/ui/map-screen"
import { AppRoute } from "@/routes"

/** Loads the page at an address ahead, as the test host doesn't wait for the import of a page or a guide. */
const load = (href: string) =>
	Option.match(AppRoute.resolve(href), {
		onNone: () => Effect.void,
		onSome: ({ route }) => Effect.promise(() => loadPage(route)),
	})

const siteLayer = (url: string) =>
	Layer.mergeAll(
		Router.memory({ routes: AppRoute, url }),
		AtomRegistry.layer,
		TestGlobalEvents.layer,
		TestMediaQueries.layer,
	).pipe(Layer.provideMerge(TestHost.layer()))

/**
 * Draws the whole site at an address on the server, then hydrates it. Fails if the browser threw away
 * any of the server's elements, state, or head. An attribute that differs is patched and goes unnoticed.
 */
export const hydrateApp = Effect.fnUntraced(function* (url: string) {
	yield* load(url)

	return yield* ssr(App, Router.props(AppRoute)).pipe(Effect.provide(siteLayer(url)))
})

/** Opens the whole site at an address, in memory, on a screen wide enough for the map's sidebar. */
export const openApp = Effect.fnUntraced(function* (url: string) {
	yield* load(url)

	const context = yield* Layer.build(siteLayer(url))

	Context.get(context, TestMediaQueries.TestMediaQueries).set(WIDE, true)

	const play = yield* HtmlPlay.make(App, Router.props(AppRoute)).pipe(Effect.provide(context))
	const router = Context.get(context, Router.Router)

	/** Follows a link to an address. */
	const visit = (href: string) => Effect.andThen(load(href), router.navigate(href))

	return {
		play,
		visit,
		back: router.back,
		address: () => decodeURIComponent(String(router.location().url)),
		hash: () => router.location().hash,
	}
})

export const button = (name: string | RegExp) => HtmlLocator.role("button", { name })

export const heading = (name: string) => HtmlLocator.role("heading", { name })

export const option = (name: string | RegExp) => HtmlLocator.role("option", { name })

export const toggle = (name: string) => HtmlLocator.role("switch", { name })
