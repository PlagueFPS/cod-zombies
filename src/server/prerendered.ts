import { Option, Predicate, Record as Rec, String as Str } from "effect"
import { Cookies } from "effect/http"
import { SIDEBAR_COOKIE } from "@/map/sidebar-state"
import { AppRoute } from "@/routes"
import { cacheHeadersOf, isListing } from "@/server/pages"

/** The Worker's static files, where the build wrote every prerendered page. */
export interface Assets {
	readonly fetch: (request: Request) => Promise<Response>
}

export interface Env {
	/** Missing where the Worker runs without its static files. */
	readonly ASSETS?: Assets
}

interface Context {
	readonly waitUntil: (work: Promise<unknown>) => void
}

/**
 * The page a request asks for, when its prerendered file is what the server would draw. That file was
 * drawn for a GET of the page's own address, with no query, for a reader whose sidebar is open.
 */
const prerenderedRoute = (request: Request) => {
	const url = new URL(request.url)

	if ((request.method !== "GET" && request.method !== "HEAD") || url.search !== "")
		return Option.none()

	return AppRoute.resolve(url.pathname).pipe(
		Option.filter(({ redirected, invalid }) => !redirected && invalid.length === 0),
		Option.map(({ route }) => route),
		// Only these run the Worker first. Cloudflare serves every other file before the Worker sees it.
		Option.filter(route => isListing(route) || Predicate.isTagged(route, "Map")),
		Option.filter(
			route =>
				!Predicate.isTagged(route, "Map") ||
				Cookies.parseHeader(request.headers.get("cookie") ?? "")[SIDEBAR_COOKIE] !== "false",
		),
	)
}

/** A 304 confirms the reader's copy, which only a prerendered file could have tagged. */
const isPage = (response: Response) =>
	response.status === 304 ||
	(response.status === 200 &&
		Str.startsWith("text/html")(response.headers.get("content-type") ?? ""))

const fromAssets = async (request: Request, assets: Assets, route: AppRoute) => {
	const response = await assets.fetch(request)

	if (!isPage(response)) return undefined

	const page = new Response(response.body, response)

	for (const [name, value] of Rec.toEntries(cacheHeadersOf(route))) page.headers.set(name, value)

	return page
}

/**
 * The Worker's `fetch`. A page the build already drew comes from the static files, and every other
 * request, such as a filtered list, a closed sidebar or an unknown map, reaches `handler`.
 */
export const withPrerendered =
	(handler: (request: Request) => Promise<Response>) =>
	async (request: Request, env: Env, context: Context) => {
		const route = prerenderedRoute(request)

		const prerendered =
			env.ASSETS !== undefined && Option.isSome(route)
				? await fromAssets(request, env.ASSETS, route.value)
				: undefined

		if (prerendered !== undefined) return prerendered

		const response = handler(request)

		// Page code a reader stops waiting for still has to finish loading, as later requests need it.
		context.waitUntil(response)

		return response
	}
