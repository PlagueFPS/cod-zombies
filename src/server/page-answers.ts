import type { Lookup } from "@/data/lookup"
import { Effect, Match, Option, Predicate } from "effect"
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http"
import { AppRoute } from "@/routes"
import { LIST_PAGE_CACHE_HEADERS } from "@/utils/constants"
import { inTurn } from "@/utils/in-turn"

/** Loads only the records of the page's own kind, so they stay out of the Worker's startup. */
const findGuide = Match.type<AppRoute>().pipe(
	Match.withReturnType<Promise<Lookup<unknown>> | null>(),
	Match.tags({
		MainQuest: ({ params }) =>
			import("../data/maps").then(({ findMainQuest }) => findMainQuest(params)),
		SideQuest: ({ params }) =>
			import("../data/side-quests").then(({ findSideQuest }) => findSideQuest(params)),
		Relic: ({ params }) => import("../data/relics").then(({ findRelic }) => findRelic(params)),
		Zombie: ({ params }) => import("../data/zombies").then(({ findZombie }) => findZombie(params)),
		Map: ({ params, search }) =>
			import("../data/interactive-map").then(({ findInteractiveMapLayer }) =>
				findInteractiveMapLayer({ ...params, layerId: search.layer }),
			),
	}),
	Match.orElse(() => null),
)

const isListing = AppRoute.isAnyOf(["MainQuests", "SideQuests", "Relics", "Bestiary", "Maps"])

/** The address without its path, such as `?ref=share`. */
const queryOf = (url: string) => new URL(url, "http://localhost").search

/**
 * Answers for what a page can't know while it renders: a guide that isn't there is a 404, one at an
 * old address is a 308 to the right one, and a listing may stay in the edge cache.
 */
export const PageAnswers = HttpRouter.middleware(renderPage =>
	Effect.gen(function* () {
		const { url } = yield* HttpServerRequest.HttpServerRequest
		const route = Option.getOrNull(AppRoute.resolve(url))?.route

		// Its records are page code too, so it takes a turn like the drawing does.
		const guide = Predicate.isUndefined(route)
			? null
			: yield* inTurn(Effect.promise(async () => findGuide(route)))

		if (guide?._tag === "Moved")
			return HttpServerResponse.redirect(`${AppRoute.print(guide.route)}${queryOf(url)}`, {
				status: 308,
			})

		const page = (yield* inTurn(renderPage)).pipe(
			HttpServerResponse.setHeader("Content-Type", "text/html; charset=utf-8"),
		)

		if (page.status !== 200 || Predicate.isUndefined(route)) return page

		return page.pipe(
			HttpServerResponse.setStatus(guide?._tag === "Missing" ? 404 : 200),
			HttpServerResponse.setHeaders(isListing(route) ? LIST_PAGE_CACHE_HEADERS : {}),
		)
	}),
).layer
