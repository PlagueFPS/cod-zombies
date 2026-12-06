import { HotkeysProvider } from "@tanstack/react-hotkeys"
import { QueryClient } from "@tanstack/react-query"
import { createRouter, stringifySearchWith } from "@tanstack/react-router"
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query"
import { Array as Arr, Predicate } from "effect"
import { DefaultError } from "@/components/default-error"
import { DefaultNotFound } from "@/components/default-not-found"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ThemeProvider } from "@/contexts/theme-provider"
import { MDX_COMPONENT_QUERY_KEY } from "@/data/query-keys"
import { routeTree } from "@/routeTree.gen"
import { getServerUrl } from "@/utils/request"
import { parseSearch, type ParsedSearchParams } from "@/utils/search-params"

/**
 * Removes keys from a search object that would serialize to noise in the URL.
 *
 * TanStack Router's default `stringifySearch` skips `undefined`/`null` but
 * still runs `JSON.stringify` on empty arrays, producing `key=%5B%5D`. Our
 * route schemas in `src/utils/validation-schemas.ts` use
 * `Schema.withDecodingDefaultKey(() => [], { encodingStrategy: "omit" })` on
 * multi-value params. The `"omit"` strategy only applies when the schema is
 * used as an encoder — TanStack only uses it for `validateSearch` (decode),
 * so those decoded `[]` defaults leak back into every `search: prev => ({
 * ...prev, ... })` navigation.
 *
 * Stripping `undefined`, `null`, and empty arrays here applies the intended
 * "omit" behavior globally, for every route, in one place — so call sites
 * can spread `prev` freely without leaking empty-array defaults to the URL.
 */
function pruneEmptySearch(search: ParsedSearchParams) {
	const out: ParsedSearchParams = {}

	for (const key in search) {
		const value = search[key]

		if (Predicate.isNullish(value)) continue

		if (Arr.isArray(value) && Arr.isArrayEmpty(value)) continue
		out[key] = value
	}

	return out
}

const baseStringifySearch = stringifySearchWith(JSON.stringify, JSON.parse)

const stringifySearch = (search: ParsedSearchParams) =>
	baseStringifySearch(pruneEmptySearch(search))

export function getRouter() {
	const serverUrl = getServerUrl()
	const queryClient = new QueryClient()

	const router = createRouter({
		routeTree,
		scrollRestoration: true,
		defaultStructuralSharing: true,
		defaultErrorComponent: DefaultError,
		defaultNotFoundComponent: DefaultNotFound,
		defaultPreload: "intent",
		parseSearch,
		stringifySearch,
		context: {
			serverUrl,
			queryClient,
		},
		Wrap: ({ children }) => (
			<HotkeysProvider>
				<ThemeProvider>
					<TooltipProvider>{children}</TooltipProvider>
				</ThemeProvider>
			</HotkeysProvider>
		),
	})

	setupRouterSsrQueryIntegration({
		router,
		queryClient,
		wrapQueryClient: true,
		dehydrateOptions: {
			shouldDehydrateQuery: query => query.queryKey[0] !== MDX_COMPONENT_QUERY_KEY,
		},
	})

	return router
}

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		/**
		 * The page is a full-screen canvas under the header, like the interactive map:
		 * the root layout drops the footer and the page margins for it.
		 */
		canvas?: boolean
	}
}
