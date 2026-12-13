import { Array as Arr, Predicate, Record as Rec, Schema } from "effect"
import { Command, Component, Head, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { TooltipProvider } from "effect/ui/kit"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { NotFound } from "@/components/not-found"
import { PageError } from "@/components/page-error"
import { ToastLayer } from "@/components/toast-layer"
import { MAP_CONFIGS } from "@/map-configs"
import { MapLoading } from "@/map/map-loading"
import { notFoundHead, siteHead } from "@/page-head"
import { pressNavigation } from "@/press-navigation"
import { AppRoute } from "@/routes"
import { SITE_TITLE } from "@/utils/constants"
import { capitalize } from "@/utils/shared-functions"

const HomePage = Component.lazy("HomePage", () => import("./pages/home").then(m => m.HomePage))

const MainQuestsPage = Component.lazy("MainQuestsPage", () =>
	import("./pages/main-quests").then(m => m.MainQuestsPage),
)

const SideQuestsPage = Component.lazy("SideQuestsPage", () =>
	import("./pages/side-quests").then(m => m.SideQuestsPage),
)

const RelicsPage = Component.lazy("RelicsPage", () =>
	import("./pages/relics").then(m => m.RelicsPage),
)

const BestiaryPage = Component.lazy("BestiaryPage", () =>
	import("./pages/bestiary").then(m => m.BestiaryPage),
)

const MapsPage = Component.lazy("MapsPage", () => import("./pages/maps").then(m => m.MapsPage))

const mapPages = new Map(
	Arr.map(Rec.toEntries(MAP_CONFIGS), ([mapId, load]) => [
		// Read by a string, as that's what an address holds.
		String(mapId),
		Component.lazy("MapPage", () =>
			Promise.all([load(), import("./pages/map")]).then(([{ config }, { makeMapPage }]) =>
				makeMapPage(mapId, config),
			),
		),
	]),
)

/** The page of the map a route shows, or null when there is no such map or it isn't a map. */
const mapPageFor = (route: AppRoute) =>
	AppRoute.isAnyOf(["Map"])(route) ? (mapPages.get(route.params.mapId) ?? null) : null

/** Whether no page has a route's address. Pages that look theirs up, such as guides, say so themselves. */
const isMissing = (route: AppRoute) =>
	Predicate.isTagged(route, "NotFound") ||
	(Predicate.isTagged(route, "Map") && mapPageFor(route) === null)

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

const LoadingPage = Component.lazy("LoadingPage", () =>
	import("./pages/loading").then(m => m.LoadingPage),
)

/** More than there are guides, so only made-up addresses ever reach it. */
const MAX_KEPT_PAGES = 1000

/** A lazy page per address, kept once made, as making it again would draw the guide from scratch. */
const pagePerAddress = <Params extends Readonly<Record<string, string>>, Page>(
	make: (params: Params) => Page,
) => {
	const pages = new Map<string, Page>()

	return (params: Params) => {
		const key = Arr.join(Rec.values(params), "/")
		const kept = pages.get(key)

		if (kept !== undefined) return kept

		if (pages.size === MAX_KEPT_PAGES) pages.clear()

		const page = make(params)
		pages.set(key, page)

		return page
	}
}

type ParamsOf<Tag extends AppRoute["_tag"]> = Extract<AppRoute, { readonly _tag: Tag }>["params"]

const mainQuestPage = pagePerAddress((params: ParamsOf<"MainQuest">) =>
	Component.lazy("MainQuestPage", () =>
		import("./pages/main-quest").then(m => m.loadMainQuestPage(params)),
	),
)

const sideQuestPage = pagePerAddress((params: ParamsOf<"SideQuest">) =>
	Component.lazy("SideQuestPage", () =>
		import("./pages/side-quest").then(m => m.loadSideQuestPage(params)),
	),
)

const relicPage = pagePerAddress((params: ParamsOf<"Relic">) =>
	Component.lazy("RelicPage", () => import("./pages/relic").then(m => m.loadRelicPage(params))),
)

const zombiePage = pagePerAddress((params: ParamsOf<"Zombie">) =>
	Component.lazy("ZombiePage", () => import("./pages/zombie").then(m => m.loadZombiePage(params))),
)

const Message = UiSchema.TaggedEnum({
	RequestedRoute: { route: AppRoute },
	LoadedRoute: { route: AppRoute },
	RetriedPage: {},
})

/** How long the current page stays while the next one loads, before its placeholder shows. */
const PATIENCE = "1 second"

type ListingRoute = Extract<AppRoute, { readonly search: { readonly page: number } }>

const listingProps = ({ search: { page, sort, ...selection } }: ListingRoute) => ({
	page,
	sort,
	selection,
})

const pages = {
	Home: () => [Router.page(HomePage)],
	MainQuests: route => [Router.page(MainQuestsPage, listingProps(route))],
	SideQuests: route => [Router.page(SideQuestsPage, listingProps(route))],
	Relics: route => [Router.page(RelicsPage, listingProps(route))],
	Bestiary: route => [Router.page(BestiaryPage, listingProps(route))],
	Maps: ({ search }) => [Router.page(MapsPage, { page: 1, selection: search })],
	Map: route => {
		const MapPage = mapPageFor(route)

		return MapPage === null ? [] : [Router.page(MapPage, { route })]
	},
	MainQuest: ({ params }) => [Router.page(mainQuestPage(params))],
	SideQuest: ({ params }) => [Router.page(sideQuestPage(params))],
	Relic: ({ params }) => [Router.page(relicPage(params))],
	Zombie: ({ params }) => [Router.page(zombiePage(params))],
	PrivacyPolicy: () => [Router.page(PrivacyPolicyPage)],
	SubscribeSuccess: () => [Router.page(SubscribeSuccessPage)],
	SubscribeError: ({ search }) => [Router.page(SubscribeErrorPage, search)],
	Unsubscribe: () => [Router.page(UnsubscribePage)],
	UnsubscribeSuccess: () => [Router.page(UnsubscribeSuccessPage)],
	UnsubscribeError: ({ search }) => [Router.page(UnsubscribeErrorPage, search)],
	NotFound: () => [],
} satisfies Router.PrefetchMap<typeof AppRoute>

export const loadPage = async (route: AppRoute) => {
	const parts: ReadonlyArray<Router.Page> = AppRoute.match(route, pages)

	for (const { component } of parts) if ("preload" in component) await component.preload()
}

export const App = Html.component({
	name: "App",
	props: Schema.Struct({ route: AppRoute }),
	model: Schema.Struct({
		route: AppRoute,
		/** The page being loaded, while `route` still shows. */
		next: Schema.NullOr(AppRoute),
		/** Counts the retries of a page that failed, as a new key draws it again. */
		attempt: Schema.Finite,
	}),
	message: Message,
}).make({
	init: $ => ({ route: $.props.route, next: null, attempt: 0 }),
	update: {
		RequestedRoute: ($, { route }) =>
			$.evolve({ next: route }).run(
				Router.awaitPrefetch(AppRoute, route, { timeout: PATIENCE }).pipe(
					Command.map(() => Message.LoadedRoute({ route })),
				),
			),
		LoadedRoute: ($, { route }) =>
			$.model.next !== null && AppRoute.print($.model.next) === AppRoute.print(route)
				? $.evolve({ route, next: null })
				: $.model,
		RetriedPage: $ => $.evolve({ attempt: $.model.attempt + 1 }),
	},
	subscriptions: ({ model: { route, next } }) => [
		Router.subscription(AppRoute, next ?? route, route => Message.RequestedRoute({ route })),
		next !== null && Router.unsettled,
		Router.prefetch(AppRoute, pages),
		pressNavigation,
	],
	head: ({ model }) => [
		// Each page sets a title of its own, so this one shows where there is none, or while it loads.
		Head.title(SITE_TITLE),
		...siteHead(),
		...(isMissing(model.route) ? notFoundHead() : []),
	],
	view: (h, { route, attempt }) => {
		const path = AppRoute.printPath(route)
		// A map fills the screen: no footer, no margins, and the window doesn't scroll. Its height
		// is set, as an ad pads the page or adds to it, which must not shrink the map. A fixed map
		// would do too, but Google shows no banner over one.
		const isCanvas = mapPageFor(route) !== null

		/** Pages with the same tag share one instance, so a listing keeps its filter box open. */
		const placed = {
			key: `${route._tag} ${attempt}`,
			fallback: ({ _tag }: { readonly _tag: string }) =>
				_tag === "Failure"
					? PageError(h, { path, onRetry: Message.RetriedPage() })
					: isCanvas
						? MapLoading(h)
						: LoadingPage(h, { props: { route }, fallback: () => h.div() }),
		}

		// Every guide is a page of its own, so none keeps the state of the one before it.
		const guidePlaced = { ...placed, key: `${path} ${attempt}` }

		const page = AppRoute.match(route, {
			Home: () => HomePage(h, placed),
			MainQuests: route => MainQuestsPage(h, { ...placed, props: listingProps(route) }),
			SideQuests: route => SideQuestsPage(h, { ...placed, props: listingProps(route) }),
			Relics: route => RelicsPage(h, { ...placed, props: listingProps(route) }),
			Bestiary: route => BestiaryPage(h, { ...placed, props: listingProps(route) }),
			Maps: ({ search }) => MapsPage(h, { ...placed, props: { page: 1, selection: search } }),
			Map: route => {
				const MapPage = mapPageFor(route)

				// Keyed by the map alone, so a new filter or layer updates the page in place.
				return MapPage === null
					? NotFound(h, {
							resource: "Map",
							name: route.params.mapId,
							trail: [
								{ href: "/maps", title: "Maps" },
								{ href: path, title: capitalize(route.params.mapId) },
							],
						})
					: MapPage(h, { ...placed, key: `${path} ${attempt}`, props: { route } })
			},
			MainQuest: ({ params }) => mainQuestPage(params)(h, guidePlaced),
			SideQuest: ({ params }) => sideQuestPage(params)(h, guidePlaced),
			Relic: ({ params }) => relicPage(params)(h, guidePlaced),
			Zombie: ({ params }) => zombiePage(params)(h, guidePlaced),
			PrivacyPolicy: () => PrivacyPolicyPage(h, placed),
			SubscribeSuccess: () => SubscribeSuccessPage(h, placed),
			SubscribeError: ({ search }) => SubscribeErrorPage(h, { ...placed, props: search }),
			Unsubscribe: () => UnsubscribePage(h, placed),
			UnsubscribeSuccess: () => UnsubscribeSuccessPage(h, placed),
			UnsubscribeError: ({ search }) => UnsubscribeErrorPage(h, { ...placed, props: search }),
			NotFound: () => NotFound(h, { resource: "Page", name: path }),
		})

		return ToastLayer(h, toasts =>
			// While one tooltip is open its neighbours open at once.
			TooltipProvider(h, {
				props: {},
				view: () =>
					h.div.class("contents").children(
						Header(h, { path }),
						h.main
							.class(
								isCanvas
									? "relative h-[calc(100dvh-(--spacing(16)+1px))] shrink-0"
									: "mt-10 mb-4 grow",
							)
							.attr("data-canvas", isCanvas ? "" : undefined)
							.children(page),
						!isCanvas && Footer(h),
						toasts,
					),
			}),
		)
	},
})
