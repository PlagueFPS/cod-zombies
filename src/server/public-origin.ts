import type { HttpServerRequest } from "effect/http"
import { pipe, String as Str } from "effect"
import { SITE_ORIGIN } from "@/utils/constants"

/** Hosts that only this machine can open, so a crawler or an inbox can't follow a link to them. */
export const isLoopbackHost = (hostname: string) => {
	const host = pipe(hostname, Str.replace(/^\[|\]$/g, ""), Str.toLowerCase)

	if (host === "localhost" || Str.endsWith(".localhost")(host)) return true

	if (host === "::1" || host === "0.0.0.0") return true

	if (Str.startsWith("127.")(host)) return true

	if (Str.startsWith("::ffff:127.")(host)) return true

	return false
}

/**
 * Resolves an origin that is safe to put in a sitemap or an email.
 *
 * @param requestUrl - The address the request came in on.
 * @param replaceLoopback - Swaps loopback hosts for {@link SITE_ORIGIN}. On in production builds,
 *   so `vp dev` keeps its own origin.
 */
export const resolvePublicOrigin = (requestUrl: URL, replaceLoopback = import.meta.env.PROD) => {
	if (replaceLoopback && isLoopbackHost(requestUrl.hostname)) return SITE_ORIGIN

	return requestUrl.origin
}

/**
 * The origin of a request's own address. It ignores `X-Forwarded-Host`, which anyone can set:
 * a newsletter link built from it would send the reader's token to another site.
 */
export const requestOrigin = ({ originalUrl }: HttpServerRequest.HttpServerRequest) =>
	resolvePublicOrigin(new URL(originalUrl, SITE_ORIGIN))
