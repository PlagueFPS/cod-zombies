import { Array as Arr, Effect, Layer, Scheduler } from "effect"
import codeFiles from "virtual:code-files"
import { document } from "virtual:effect/ui/document"
import { AppRoute } from "@/routes"
import { CrawlerRoutes } from "@/server/crawlers"
import { FormRoutes } from "@/server/forms"
import { NewsletterLinkRoutes } from "@/server/newsletter-links"
import { pagesIn } from "@/server/pages"

// The Workers runtime refuses I/O that belongs to another request. The default
// scheduler can resume one request's work inside another one.
const SyncScheduler = Layer.succeed(Scheduler.Scheduler, new Scheduler.MixedScheduler("sync"))

export default Layer.mergeAll(
	pagesIn(document, codeFiles),
	FormRoutes,
	NewsletterLinkRoutes,
	CrawlerRoutes,
).pipe(Layer.provideMerge(SyncScheduler))

/**
 * Every page but the error pages. A map's file shows its first layer with the sidebar open, and the
 * Worker draws it any other way a reader asks for.
 */
export const prerender = Effect.map(
	Effect.promise(() => import("./server/guide-pages")),
	({ guidePages }) => {
		const { mainQuests, sideQuests, relics, zombies, maps } = guidePages()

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
			...maps,
		]
	},
)
