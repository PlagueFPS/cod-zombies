import { expect, type Page, test } from "@playwright/test"

const portrait = (page: Page) => page.getByRole("img", { name: "Hellhound image" })

const opacity = (page: Page) =>
	portrait(page).evaluate(image => Number(getComputedStyle(image).opacity))

test("fades an image in once it has loaded, even before the page's code runs", async ({ page }) => {
	const sent = Promise.withResolvers<void>()

	// Without its code, as on a slow connection, so only what the server sent can show the image.
	await page.route("**/entry.client*", route => route.abort())
	await page.route("**/zombies/hellhound*", async route => {
		await sent.promise
		await route.continue()
	})
	await page.goto("/bestiary/hellhound", { waitUntil: "commit" })
	await expect(portrait(page)).toBeAttached()
	expect(await opacity(page)).toBeLessThan(0.05)

	sent.resolve()
	await expect.poll(() => opacity(page)).toBe(1)
})

test.describe("without scripts", () => {
	test.use({ javaScriptEnabled: false })

	test("shows images", async ({ page }) => {
		await page.goto("/bestiary/hellhound")
		await expect(portrait(page)).toHaveCSS("opacity", "1")
	})
})
