import { Effect, Fiber, Option, Predicate, String as Str, Array as Arr } from "effect"
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http"
import { AtomRegistry } from "effect/reactivity"
import { Router } from "effect/ui"
import { HtmlServer } from "effect/ui/html"
import { App } from "@/App"
import { SIDEBAR_COOKIE, SidebarOpen } from "@/map/sidebar-state"
import { AppRoute } from "@/routes"
import { findContent } from "@/routing/find-content"
import { Lookup } from "@/routing/lookup"
import { type CodeFiles, preloadPageCode } from "@/server/page-code"
import { LIST_PAGE_CACHE_HEADERS } from "@/utils/constants"

/** Writes a rendered page into `index.html`, as `virtual:effect/ui/document` does. */
type Document = (page: HtmlServer.Rendered<typeof App.model.Type>) => string

export const isListing = AppRoute.isAnyOf([
	"MainQuests",
	"SideQuests",
	"Relics",
	"Bestiary",
	"Maps",
])

/** The address without its path, such as `?ref=share`. */
const queryOf = (url: string) => new URL(url, "http://localhost").search

/** A route's address with the search params it was asked with, but for those it can't read. */
const withoutInvalid = (route: AppRoute, url: string, invalid: ReadonlyArray<string>) => {
	const { searchParams } = new URL(url, "http://localhost")

	for (const name of invalid) searchParams.delete(name)

	const query = searchParams.toString()

	return `${AppRoute.printPath(route)}${query === "" ? "" : `?${query}`}`
}

/** The page at an address typed with capitals, as in `/Bestiary`. Every address of the site is lowercase. */
const lowercaseRoute = (url: string) => {
	const { pathname } = new URL(url, "http://localhost")

	// Not the escapes, such as `%C5`, which mean the same either way.
	const lowercase = Arr.join(
		// Splitting on a group keeps what it matched, so every second part is an escape.
		Arr.map(Str.split(pathname, /(%[\dA-F]{2})/i), (part, index) =>
			index % 2 === 1 ? part : Str.toLowerCase(part),
		),
		"",
	)

	return lowercase === pathname
		? Option.none()
		: Option.filter(AppRoute.resolve(lowercase), ({ notFound }) => !notFound)
}

const render = HtmlServer.renderToHtml(App, Router.props(AppRoute), {
	// The first page a Worker draws may take longer to load its code than the default half a second,
	// and giving up would answer with a placeholder.
	budget: "10 seconds",
})

/**
 * Draws a page, and comes back to the request that asked for it. `Component.lazy` wakes every render
 * that waits for its code from the one request that loads it, and the Workers runtime refuses a
 * response made inside another request. A timer of the request's own leads back to it.
 */
const inOwnRequest = <A, E, R>(draw: Effect.Effect<A, E, R>) =>
	Effect.gen(function* () {
		const drawing = yield* Effect.forkChild(draw, { startImmediately: true })

		while (drawing.pollUnsafe() === undefined) yield* Effect.sleep("1 millis")

		return yield* Fiber.join(drawing)
	})

/**
 * Answers every address the app has a route for. Its status says what the page shows: a guide that
 * isn't there is a 404, and one at an old address is a 308 to the right one.
 */
const answer = Effect.fnUntraced(function* (
	request: HttpServerRequest.HttpServerRequest,
	document: Document,
	codeFiles: CodeFiles,
) {
	const { url } = request
	const lowercase = lowercaseRoute(url)

	if (Option.isSome(lowercase))
		return HttpServerResponse.redirect(
			`${AppRoute.printPath(lowercase.value.route)}${queryOf(url)}`,
			{ status: 308 },
		)

	const resolved = AppRoute.resolve(url)

	if (Option.isNone(resolved)) return HttpServerResponse.text("Not found", { status: 404 })
	const { route, invalid, redirected, notFound } = resolved.value

	const content = yield* Effect.promise(async () => findContent(route))

	if (content !== null && Lookup.$is("Moved")(content))
		return HttpServerResponse.redirect(`${AppRoute.print(content.route)}${queryOf(url)}`, {
			status: 308,
		})

	if (redirected)
		return HttpServerResponse.redirect(AppRoute.print(route), {
			status: invalid.length > 0 ? 302 : 301,
		})

	// Temporary, as the same params may be read later, if the routes change.
	if (invalid.length > 0)
		return HttpServerResponse.redirect(withoutInvalid(route, url, invalid), { status: 302 })

	const rendered = yield* inOwnRequest(
		render.pipe(
			Effect.provide([
				Router.static({ routes: AppRoute, url }),
				// Atoms hold what one reader set, so no two requests share them.
				AtomRegistry.layerOptions({
					initialValues: [[SidebarOpen.atom, request.cookies[SIDEBAR_COOKIE] !== "false"]],
				}),
			]),
		),
	)

	const shown =
		content !== null && Lookup.$is("Found")(content) ? Option.some(content.value) : Option.none()

	const preload = yield* Effect.promise(() => preloadPageCode(codeFiles, route, shown))

	const page = HttpServerResponse.text(document({ ...rendered, head: rendered.head + preload }), {
		contentType: "text/html; charset=utf-8",
	})

	// A page with a broken part must not stay in a cache.
	if (rendered.failures.length > 0) return HttpServerResponse.setStatus(page, 500)

	if (notFound || (content !== null && Lookup.$is("Missing")(content)))
		return HttpServerResponse.setStatus(page, 404)

	return HttpServerResponse.setHeaders(page, cacheHeadersOf(route))
})

/** How long caches may keep a page that drew without trouble. */
export const cacheHeadersOf = (route: AppRoute): Readonly<Record<string, string>> => {
	if (isListing(route)) return LIST_PAGE_CACHE_HEADERS

	// A map's sidebar is drawn as this reader left it, so no cache may show it to another.
	return Predicate.isTagged(route, "Map")
		? { "Cache-Control": "private, max-age=0, must-revalidate" }
		: {}
}

/** Every page of the site, each written into the whole HTML document. */
export const pagesIn = (document: Document, codeFiles: CodeFiles = {}) =>
	HttpRouter.add("GET", "*", request => answer(request, document, codeFiles))
