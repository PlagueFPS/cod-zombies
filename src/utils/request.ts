import { createIsomorphicFn } from "@tanstack/react-start"
import { getRequestUrl } from "@tanstack/react-start/server"
import { SITE_ORIGIN } from "@/utils/constants"
import { resolvePublicOrigin } from "@/utils/public-origin"

/**
 * Resolves the public origin for absolute URLs in page metadata.
 *
 * Production pages always use {@link SITE_ORIGIN}: Workers Cache ignores the host, so a page cached
 * from the apex domain or a preview URL would otherwise serve that host's canonical link.
 */
export const getServerUrl = createIsomorphicFn()
	.server(() =>
		import.meta.env.PROD
			? SITE_ORIGIN
			: resolvePublicOrigin(getRequestUrl({ xForwardedHost: true, xForwardedProto: true })),
	)
	.client(() => window.location.origin)
