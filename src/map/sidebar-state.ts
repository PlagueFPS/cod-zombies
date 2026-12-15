import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"

export const SIDEBAR_COOKIE = "sidebar_state"

const YEAR_IN_SECONDS = 60 * 60 * 24 * 365

/** The first `sidebar_state` cookie's value, as the server's parser reads it. */
const SIDEBAR_VALUE = new RegExp(`(?:^|;)\\s*${SIDEBAR_COOKIE}\\s*=\\s*([^;]*?)\\s*(?:;|$)`)

/**
 * Whether a `Cookie` header says the reader closed the sidebar. A pattern keeps the browser free of a
 * cookie library.
 */
export const isSidebarClosed = (cookieHeader: string) =>
	SIDEBAR_VALUE.exec(cookieHeader)?.[1] === "false"

/**
 * Whether the sidebar beside the map is open, kept in a cookie. The server reads the same cookie and
 * gives each request its own value, so a closed sidebar never flashes.
 */
export const SidebarOpen = UiAtom.share(
	Atom.writable(
		() => typeof document === "undefined" || !isSidebarClosed(document.cookie),
		(context, open: boolean) => {
			document.cookie = `${SIDEBAR_COOKIE}=${open}; path=/; max-age=${YEAR_IN_SECONDS}; samesite=lax`
			context.setSelf(open)
		},
	).pipe(Atom.keepAlive),
	{ name: "MapSidebarOpen", schema: Schema.Boolean },
)
