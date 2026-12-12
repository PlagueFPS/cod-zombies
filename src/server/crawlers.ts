import { Effect, Layer } from "effect"
import { HttpRouter, HttpServerResponse } from "effect/http"
import { SITE_ORIGIN } from "@/utils/constants"
import { inTurn } from "@/utils/in-turn"

const robots = `User-agent: *
Allow: /
Allow: /cdn-cgi/image/
Disallow: /newsletter/**
Disallow: /cdn-cgi/

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`

const RobotsRoute = HttpRouter.add(
	"GET",
	"/robots.txt",
	Effect.succeed(HttpServerResponse.text(robots)),
)

const SitemapRoute = HttpRouter.add(
	"GET",
	"/sitemap.xml",
	Effect.gen(function* () {
		// Every guide's record loads with it, so the Worker waits for the first request that needs it.
		const { makeSitemap } = yield* inTurn(Effect.promise(() => import("./sitemap")))

		return HttpServerResponse.text(makeSitemap(), {
			contentType: "application/xml",
			// It only changes on deploy, which starts a new edge cache.
			headers: {
				"CDN-Cache-Control": "public, max-age=0, s-maxage=31536000",
				"Cache-Control": "public, max-age=0, must-revalidate",
			},
		})
	}),
)

export const CrawlerRoutes = Layer.merge(RobotsRoute, SitemapRoute)
