import { expect, test } from "@playwright/test"
import { dynamicRoutes, indexRoutes } from "./fixtures/routes"
import { expectImageUrlResponds, getMetaContent } from "./helpers/metadata"

const routesWithMetadata = [...indexRoutes, ...dynamicRoutes]

test.describe("Open Graph metadata", () => {
	for (const route of routesWithMetadata) {
		test(`${route} exposes usable social metadata`, async ({ page, request }) => {
			const response = await page.goto(route)
			expect(response?.ok(), `${route} should render HTML`).toBe(true)

			const html = await page.content()
			const ogImage = getMetaContent(html, { property: "og:image" })
			const twitterTitle = getMetaContent(html, { name: "twitter:title" })

			expect(ogImage, `${route} should include og:image`).toBeTruthy()
			expect(twitterTitle, `${route} should include twitter:title`).toBeTruthy()

			await expectImageUrlResponds(request, ogImage!)
		})
	}
})

test.describe("canonical URLs", () => {
	for (const route of routesWithMetadata) {
		test(`${route} uses the same URL in its canonical, og:url, and the sitemap`, async ({
			page,
			request,
		}) => {
			const sitemap = await (await request.get("/sitemap.xml")).text()
			// WebKit drops a navigation's body once the page has loaded, so ask the server again.
			const html = await (await request.get(route)).text()
			await page.goto(route)
			const canonicals = await page.locator('link[rel="canonical"]').all()

			expect(canonicals).toHaveLength(1)

			const canonical = await canonicals[0]!.getAttribute("href")

			expect(canonical).not.toMatch(/\/$/)
			expect(sitemap).toContain(`<loc>${canonical}</loc>`)
			expect(getMetaContent(html, { property: "og:url" })).toBe(canonical)
		})
	}

	test("missing guides have no canonical", async ({ page }) => {
		const response = await page.goto("/main-quests/black-ops-7/not-a-map")

		expect(response?.status()).toBe(404)
		await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
	})
})
