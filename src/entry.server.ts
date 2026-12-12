import { Array as Arr, Effect, Layer, Scheduler } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { layerHttp } from "effect/ui/html/HtmlServerHttp"
import { document } from "virtual:effect/ui/document"
import { App } from "@/App"
import { AppRoute } from "@/routes"
import { CrawlerRoutes } from "@/server/crawlers"
import { FormRoutes } from "@/server/forms"
import { NewsletterLinkRoutes } from "@/server/newsletter-links"
import { PageAnswers } from "@/server/page-answers"

const Pages = layerHttp(App, {
	routes: AppRoute,
	document,
	// Giving up before a page's code has loaded would leave the next request waiting on it. See `inTurn`.
	budget: "10 seconds",
	// A page with a broken part must not stay in a cache.
	status: ({ _tag }, { failures }) => {
		if (failures.length > 0) return 500

		return _tag === "NotFound" ? 404 : 200
	},
}).pipe(Layer.provide([PageAnswers, AtomRegistry.layer]))

// The Workers runtime refuses I/O that belongs to another request. The default
// scheduler can resume one request's work inside another one.
const SyncScheduler = Layer.succeed(Scheduler.Scheduler, new Scheduler.MixedScheduler("sync"))

export default Layer.mergeAll(Pages, FormRoutes, NewsletterLinkRoutes, CrawlerRoutes).pipe(
	Layer.provideMerge(SyncScheduler),
)

/** Every page but the error pages and the maps, as their addresses decide what they show. */
export const prerender = Effect.map(
	Effect.promise(() => import("./server/guide-pages")),
	({ guidePages }) => {
		const { mainQuests, sideQuests, relics, zombies } = guidePages()

		return [
			AppRoute.Home.href(),
			AppRoute.MainQuests.href(),
			AppRoute.SideQuests.href(),
			AppRoute.Relics.href(),
			AppRoute.Bestiary.href(),
			AppRoute.Maps.href(),
			AppRoute.PrivacyPolicy.href(),
			AppRoute.SubscribeSuccess.href(),
			AppRoute.Unsubscribe.href(),
			AppRoute.UnsubscribeSuccess.href(),
			...Arr.map([...mainQuests, ...sideQuests, ...relics, ...zombies], ({ path }) => path),
		]
	},
)
