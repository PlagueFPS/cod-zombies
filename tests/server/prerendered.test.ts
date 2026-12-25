import { HttpRouter } from "effect/http"
import { afterAll, describe, expect, test } from "vite-plus/test"
import { pagesIn } from "@/server/pages"
import { type Env, withPrerendered } from "@/server/prerendered"

const { handler, dispose } = HttpRouter.toWebHandler(
	pagesIn(({ head, html }) => head + html),
	{ disableLogger: true },
)

afterAll(dispose)

const PRERENDERED = "<!doctype html><title>prerendered</title>"

/** Static files as the build writes them, each answering like Cloudflare's asset server. */
const assets: Env["ASSETS"] = {
	fetch: async request =>
		["/maps/terminus", "/main-quests"].includes(new URL(request.url).pathname)
			? new Response(PRERENDERED, {
					headers: {
						"Content-Type": "text/html",
						"Cache-Control": "public, max-age=0, must-revalidate",
					},
				})
			: new Response("Not found", { status: 404 }),
}

const fetchPage = withPrerendered(handler)

const get = (path: string, init: { cookie?: string; env?: Env } = {}) =>
	fetchPage(
		new Request(`https://example.com${path}`, { headers: { cookie: init.cookie ?? "" } }),
		init.env ?? { ASSETS: assets },
		{ waitUntil: () => {} },
	)

const isPrerendered = async (response: Response) => (await response.text()) === PRERENDERED

describe("the Worker", () => {
	test("answers a map with its prerendered file, kept from shared caches", async () => {
		const response = await get("/maps/terminus", { cookie: "sidebar_state=true" })

		expect(response.status).toBe(200)
		expect(response.headers.get("cache-control")).toBe("private, max-age=0, must-revalidate")
		expect(await isPrerendered(response)).toBe(true)
	})

	test("answers a listing with its prerendered file and the listing cache headers", async () => {
		const response = await get("/main-quests")

		expect(response.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate")
		expect(response.headers.get("cloudflare-cdn-cache-control")).toBe("public, max-age=31536000")
		expect(await isPrerendered(response)).toBe(true)
	})

	test("draws a map whose reader closed the sidebar", async () => {
		const response = await get("/maps/terminus", { cookie: "theme=dark; sidebar_state=false" })

		expect(response.headers.get("cache-control")).toBe("private, max-age=0, must-revalidate")
		expect(await response.text()).toMatch(/<aside[^>]*\sinert/)
	})

	test("reads only the sidebar's own cookie", async () => {
		expect(
			await isPrerendered(await get("/maps/terminus", { cookie: "old_sidebar_state=false" })),
		).toBe(true)
	})

	test.each([
		["/main-quests?game=black-ops-6", 200],
		["/maps/terminus?layer=attic", 404],
		["/maps/terminus?bogus=1", 200],
		["/relics?page=0", 302],
		["/maps/terminus/", 301],
		["/maps/nowhere", 404],
		["/relics/", 301],
	])("draws %s, a %i, instead of serving a file", async (path, status) => {
		const response = await get(path)

		expect(response.status).toBe(status)
		expect(await isPrerendered(response)).toBe(false)
	})

	test("draws every page where it has no static files", async () => {
		const response = await get("/maps/terminus", { env: {} })

		expect(response.status).toBe(200)
		expect(await isPrerendered(response)).toBe(false)
	})
})
