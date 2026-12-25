import type { View } from "effect/ui"
import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Match, Record as Rec, Schema } from "effect"
import { Component, Head, Router } from "effect/ui"
import { Html, HtmlHead } from "effect/ui/html"
import { TooltipProvider } from "effect/ui/kit"
import { Footer } from "@/components/layout/footer"
import { Header } from "@/components/layout/header"
import { WatchImages } from "@/components/layout/load-state"
import { NotFound } from "@/components/layout/not-found"
import { PageError } from "@/components/layout/page-error"
import { ToastLayer } from "@/components/layout/toast-layer"
import { GuideQuery, guideQueryLayer } from "@/guides/guide-query"
import { isMapId, MapConfigQuery, mapConfigQueryLayer } from "@/map/map-config-query"
import { MapLoading } from "@/pages/loading/map-loading"
import { AppRoute } from "@/routes"
import { loadContent } from "@/routing/find-content"
import { pressNavigation } from "@/routing/press-navigation"
import { RouteOutlet } from "@/routing/route-outlet"
import { warmPageCode } from "@/routing/warm-page-code"
import { notFoundHead, siteHead } from "@/seo"
import { SITE_TITLE } from "@/utils/constants"

const HomePage = Component.lazy("HomePage", () => import("./pages/home").then(m => m.HomePage))

const MainQuestsPage = Component.lazy("MainQuestsPage", () =>
	import("./pages/main-quests").then(m => m.MainQuestsPage),
)

const MainQuestPage = Component.lazy("MainQuestPage", () =>
	import("./pages/main-quest").then(m => m.MainQuestPage),
)

const SideQuestsPage = Component.lazy("SideQuestsPage", () =>
	import("./pages/side-quests").then(m => m.SideQuestsPage),
)

const SideQuestPage = Component.lazy("SideQuestPage", () =>
	import("./pages/side-quest").then(m => m.SideQuestPage),
)

const RelicsPage = Component.lazy("RelicsPage", () =>
	import("./pages/relics").then(m => m.RelicsPage),
)

const RelicPage = Component.lazy("RelicPage", () => import("./pages/relic").then(m => m.RelicPage))

const BestiaryPage = Component.lazy("BestiaryPage", () =>
	import("./pages/bestiary").then(m => m.BestiaryPage),
)

const ZombiePage = Component.lazy("ZombiePage", () =>
	import("./pages/zombie/zombie").then(m => m.ZombiePage),
)

const MapsPage = Component.lazy("MapsPage", () => import("./pages/maps").then(m => m.MapsPage))

const MapPage = Component.lazy("MapPage", () => import("./pages/map").then(m => m.MapPage))

const PrivacyPolicyPage = Component.lazy("PrivacyPolicyPage", () =>
	import("./pages/privacy-policy").then(m => m.loadPrivacyPolicyPage()),
)

const SubscribeSuccessPage = Component.lazy("SubscribeSuccessPage", () =>
	import("./pages/newsletter").then(m => m.SubscribeSuccessPage),
)

const SubscribeErrorPage = Component.lazy("SubscribeErrorPage", () =>
	import("./pages/newsletter").then(m => m.SubscribeErrorPage),
)

const UnsubscribePage = Component.lazy("UnsubscribePage", () =>
	import("./pages/newsletter").then(m => m.UnsubscribePage),
)

const UnsubscribeSuccessPage = Component.lazy("UnsubscribeSuccessPage", () =>
	import("./pages/newsletter").then(m => m.UnsubscribeSuccessPage),
)

const UnsubscribeErrorPage = Component.lazy("UnsubscribeErrorPage", () =>
	import("./pages/newsletter").then(m => m.UnsubscribeErrorPage),
)

// What stands in for a page that takes long to load. A quick one never asks for its code.

const MainQuestLoading = Component.lazy("MainQuestLoading", () =>
	import("./pages/loading/quest-loading").then(m => m.MainQuestLoading),
)

const SideQuestLoading = Component.lazy("SideQuestLoading", () =>
	import("./pages/loading/quest-loading").then(m => m.SideQuestLoading),
)

const RelicLoading = Component.lazy("RelicLoading", () =>
	import("./pages/loading/relic-loading").then(m => m.RelicLoading),
)

const ZombieLoading = Component.lazy("ZombieLoading", () =>
	import("./pages/loading/zombie-loading").then(m => m.ZombieLoading),
)

const PrivacyPolicyLoading = Component.lazy("PrivacyPolicyLoading", () =>
	import("./pages/loading/privacy-policy-loading").then(m => m.PrivacyPolicyLoading),
)

/** Draws the placeholder of a page. */
type Placeholder = <M>(h: HtmlTypes.H<M>) => View.Content<M, PageServices>

const blank: Placeholder = h => h.div()

const placeholder =
	<Props>(Loading: Component.Lazy<Props, never, never, never, {}>, props: Props): Placeholder =>
	h =>
		Loading(h, { props, fallback: () => blank(h) })

interface Placed<M> {
	readonly key: string
	/** Shown when the page fails. */
	readonly failed: () => View.Content<M, PageServices>
}

/** What pages take from the app: its queries, and the services it runs with. */
type PageServices = Component.Requirements<
	typeof HomePage | typeof MainQuestPage | typeof MapPage | typeof MapsPage
>

/** A page, with the same props for `Router.prefetch` to load it ahead. */
interface Screen {
	readonly page: Router.Page<GuideQuery | MapConfigQuery>
	/** Whether the page fills the screen under the header, as a map does. */
	readonly isCanvas: boolean
	readonly draw: <M>(h: HtmlTypes.H<M>, placed: Placed<M>) => View.Content<M, PageServices>
}

const screen = <Props>(
	Page: Component.Lazy<Props, never, PageServices, never, {}>,
	props: Props,
	loading = blank,
): Screen => ({
	page: Router.page(Page, props),
	isCanvas: false,
	draw: (h, { key, failed }) =>
		Page(h, {
			key,
			props,
			fallback: ({ _tag }) => (_tag === "Failure" ? failed() : loading(h)),
		}),
})

type DetailQueries = Component.Queries<typeof MainQuestPage | typeof MapPage>

/** A page that shows its placeholder itself too, while its guide or map loads. */
const detail = <Props>(
	Page: Component.Lazy<Props, never, PageServices, "loading", DetailQueries>,
	props: Props,
	loading: Placeholder,
	isCanvas = false,
): Screen => ({
	page: Router.page(Page, props),
	isCanvas,
	draw: (h, { key, failed }) =>
		Page(h, {
			key,
			props,
			fallback: ({ _tag }) => (_tag === "Failure" ? failed() : loading(h)),
			slots: { loading: loading(h) },
		}),
})

type ListingRoute = Extract<AppRoute, { readonly search: { readonly page: number } }>

const listingProps = ({ search: { page, sort, ...selection } }: ListingRoute) => ({
	page,
	sort,
	selection,
})

/** The page of every route, or null where there is none. */
const screenOf = (route: AppRoute): Screen | null =>
	AppRoute.match(route, {
		Home: () => screen(HomePage, {}),
		MainQuests: route => screen(MainQuestsPage, listingProps(route)),
		MainQuest: ({ params }) =>
			detail(MainQuestPage, { params }, placeholder(MainQuestLoading, { params })),
		SideQuests: route => screen(SideQuestsPage, listingProps(route)),
		SideQuest: ({ params }) =>
			detail(SideQuestPage, { params }, placeholder(SideQuestLoading, { params })),
		Relics: route => screen(RelicsPage, listingProps(route)),
		Relic: ({ params }) => detail(RelicPage, { params }, placeholder(RelicLoading, { params })),
		Bestiary: route => screen(BestiaryPage, listingProps(route)),
		Zombie: ({ params }) => detail(ZombiePage, { params }, placeholder(ZombieLoading, { params })),
		Maps: ({ search }) => screen(MapsPage, { page: 1, selection: search }),
		Map: route =>
			isMapId(route.params.mapId)
				? detail(MapPage, { route }, MapLoading, true)
				: detail(MapPage, { route }, blank),
		PrivacyPolicy: () => screen(PrivacyPolicyPage, {}, placeholder(PrivacyPolicyLoading, {})),
		SubscribeSuccess: () => screen(SubscribeSuccessPage, {}),
		SubscribeError: ({ search }) => screen(SubscribeErrorPage, search),
		Unsubscribe: () => screen(UnsubscribePage, {}),
		UnsubscribeSuccess: () => screen(UnsubscribeSuccessPage, {}),
		UnsubscribeError: ({ search }) => screen(UnsubscribeErrorPage, search),
		NotFound: () => null,
	})

/** What `Router.prefetch` loads for each route. */
const pages = Rec.map(AppRoute.cases, () => (route: AppRoute) => {
	const screen = screenOf(route)

	return screen === null ? [] : [screen.page]
})

/**
 * Loads all that a route's page needs to draw: its code, and its guide or map. The browser waits for it
 * before it takes over from the server. What doesn't load shows its error once the app runs.
 */
export const loadPage = (route: AppRoute) => {
	const component = screenOf(route)?.page.component

	return Promise.allSettled([
		component !== undefined && "preload" in component ? component.preload() : Promise.resolve(),
		loadContent(route),
	])
}

const loadGuideCode = async () => {
	await import("./guides/load-guide")
}

const loadCarousel = () => import("./guides/lazy-islands").then(m => m.Carousel.preload())

/** What every item of a list needs, whichever one the reader opens. */
const itemCode = Match.type<AppRoute>().pipe(
	Match.withReturnType<ReadonlyArray<() => Promise<void>>>(),
	Match.tags({
		// Nearly every main quest has a carousel, and few other guides do.
		MainQuests: () => [MainQuestPage.preload, loadGuideCode, loadCarousel],
		SideQuests: () => [SideQuestPage.preload, loadGuideCode],
		Relics: () => [RelicPage.preload, loadGuideCode],
		Bestiary: () => [ZombiePage.preload, loadGuideCode],
		Maps: () => [MapPage.preload],
	}),
	Match.orElse(() => []),
)

const warmItemCode = (route: AppRoute) => {
	const loads = itemCode(route)

	return Arr.isReadonlyArrayEmpty(loads) ? [] : [warmPageCode(route._tag, loads)]
}

const NotFoundPage = Html.component({
	name: "NotFoundPage",
	props: Schema.Struct({ path: Schema.String }),
	model: Schema.Null,
	message: Schema.Never,
	restore: false,
}).make({
	init: () => null,
	update: $ => $.model,
	head: () => notFoundHead(),
	view: h => NotFound(h, { resource: "Page", name: h.props.path }),
})

export const App = Html.component({
	name: "App",
	props: RouteOutlet.Props,
	model: RouteOutlet.Model,
	message: RouteOutlet.Message,
})
	.make({
		init: RouteOutlet.init,
		update: RouteOutlet.update,
		subscriptions: ({ model }) => [
			...RouteOutlet.subscriptions(model),
			Router.prefetch(AppRoute, pages),
			pressNavigation,
			...warmItemCode(model.route),
		],
		head: ({ model }) => {
			const screen = screenOf(model.route)

			return [
				Head.title(SITE_TITLE),
				...siteHead(),
				// The window doesn't scroll under a map. On `<body>` itself, as a rule that looked for the
				// map inside it would be checked again whenever anything on the page changed.
				...(screen?.isCanvas === true ? [HtmlHead.bodyData("data-canvas", "")] : []),
			]
		},
		view: (h, { route }) => {
			const path = AppRoute.printPath(route)
			const screen = screenOf(route)
			// A map fills the screen: no footer, no margins, and the window doesn't scroll. Its height
			// is set, as an ad pads the page or adds to it, which must not shrink the map. A fixed map
			// would do too, but Google shows no banner over one.
			const isCanvas = screen?.isCanvas ?? false

			const page =
				screen?.draw(h, {
					// Each guide and map starts afresh. A listing's address stays the same as its filters
					// change, so its filter box stays open.
					key: path,
					failed: () => PageError(h, { path, onRetry: RouteOutlet.Message.RetriedPage() }),
				}) ?? NotFoundPage(h, { props: { path } })

			return ToastLayer(h, toasts =>
				// While one tooltip is open its neighbours open at once.
				TooltipProvider(h, {
					props: {},
					view: () =>
						h.div
							.class(cn("contents"))
							.onMount(WatchImages())
							.children(
								Header(h, { path }),
								h.main
									.class(
										cn(
											isCanvas
												? "relative h-[calc(100dvh-(--spacing(16)+1px))] shrink-0"
												: "mt-10 mb-4 grow",
										),
									)
									.children(page),
								!isCanvas && Footer(h),
								toasts,
							),
				}),
			)
		},
	})
	.pipe(Component.provide([guideQueryLayer, mapConfigQueryLayer]))
