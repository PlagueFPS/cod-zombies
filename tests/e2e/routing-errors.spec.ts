import { expect, test } from "@playwright/test"

test.describe("routing and error surfaces", () => {
	test("shows the global not-found UI for unknown routes", async ({ page }) => {
		await page.goto("/definitely-not-a-real-route")

		await expect(page.getByRole("heading", { name: "Page could not be found" })).toBeVisible()
		await expect(page.getByText("Back to Home")).toBeVisible()
	})

	for (const path of [
		"/nothing-here",
		"/bestiary/nobody",
		"/maps/nowhere",
		"/maps/terminus?layer=attic",
	])
		test(`keeps ${path} out of search engines`, async ({ request }) => {
			// A server that has just started draws a placeholder while it compiles the page.
			await expect(async () => {
				const response = await request.get(path)
				const html = await response.text()

				expect(response.status()).toBe(404)
				expect(html).toContain('content="noindex"')
				expect(html).toMatch(/<title[^>]*>Page not found/)
				expect(html).toContain("<footer")
			}).toPass()
		})

	test("shows route-specific not-found UI for missing dynamic content", async ({ page }) => {
		await page.goto("/bestiary/not-a-zombie")

		await expect(page).toHaveURL(/\/bestiary\/not-a-zombie$/)
		await expect(page.getByRole("heading", { name: "Zombie could not be found" })).toBeVisible()
		await expect(page.getByText("Not A Zombie").last()).toBeVisible()
		await expect(page.getByText("View Bestiary")).toBeVisible()
	})

	for (const { name, wrongPath, canonicalPath, heading } of [
		{
			name: "main quest",
			wrongPath: "/main-quests/foo/totenreich",
			canonicalPath: "/main-quests/black-ops-7/totenreich",
			heading: "Totenreich",
		},
		{
			name: "relic",
			wrongPath: "/relics/foo/lawyers-pen",
			canonicalPath: "/relics/black-ops-7/lawyers-pen",
			heading: "Lawyer's Pen",
		},
		{
			name: "side quest with the wrong game and map",
			wrongPath: "/side-quests/x/y/free-500-points",
			canonicalPath: "/side-quests/black-ops-3/shadows-of-evil/free-500-points",
			heading: "Free 500 Points",
		},
		{
			name: "side quest with only the wrong map",
			wrongPath: "/side-quests/black-ops-3/y/free-500-points",
			canonicalPath: "/side-quests/black-ops-3/shadows-of-evil/free-500-points",
			heading: "Free 500 Points",
		},
	]) {
		test(`permanently redirects a ${name} URL to its guide`, async ({ page, request }) => {
			const response = await request.get(`${wrongPath}?ref=share`, { maxRedirects: 0 })

			expect(response.status()).toBe(308)

			await page.goto(`${wrongPath}?ref=share#top`)

			await expect(page).toHaveURL(`${canonicalPath}?ref=share#top`)
			await expect(page.getByRole("heading", { name: heading, exact: true }).first()).toBeVisible()
		})
	}

	for (const { path, heading } of [
		{ path: "/main-quests/foo/not-a-map", heading: "Main Quest could not be found" },
		{ path: "/relics/foo/not-a-relic", heading: "Relic could not be found" },
		{ path: "/side-quests/x/y/not-a-quest", heading: "Side Quest could not be found" },
	]) {
		test(`keeps ${path} not found`, async ({ page }) => {
			const response = await page.goto(path)

			expect(response?.status()).toBe(404)
			await expect(page).toHaveURL(path)
			await expect(page.getByRole("heading", { name: heading })).toBeVisible()
		})
	}

	test("shows the subscription error route message", async ({ page }) => {
		await page.goto("/newsletter/subscribe/error?message=Test%20failure")

		await expect(page.getByRole("heading", { name: "Subscribe Failed" })).toBeVisible()
		await expect(page.getByText("Test failure")).toBeVisible()
		await expect(page.getByText("Return to Homepage")).toBeVisible()
	})
})
