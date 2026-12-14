import { Schema, String as Str } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"

export const SIDEBAR_COOKIE = "sidebar_state"

const YEAR_IN_SECONDS = 60 * 60 * 24 * 365

/**
 * Whether the sidebar beside the map is open, kept in a cookie. The server reads the same cookie and
 * gives each request its own value, so a closed sidebar never flashes.
 */
export const SidebarOpen = UiAtom.share(
	Atom.writable(
		() =>
			typeof document === "undefined" || !Str.includes(`${SIDEBAR_COOKIE}=false`)(document.cookie),
		(context, open: boolean) => {
			document.cookie = `${SIDEBAR_COOKIE}=${open}; path=/; max-age=${YEAR_IN_SECONDS}; samesite=lax`
			context.setSelf(open)
		},
	).pipe(Atom.keepAlive),
	{ name: "MapSidebarOpen", schema: Schema.Boolean },
)
