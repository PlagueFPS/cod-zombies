import type { Page } from "./test"
import { expectHydrated } from "./helpers/ui"
import { expect, test } from "./test"

/** Takes away every code file not loaded yet, as a deploy does, until a new document asks for them. */
const deploy = async (page: Page, { forGood }: { readonly forGood: boolean }) => {
	let isGone = true

	page.on("request", request => {
		if (request.isNavigationRequest()) isGone = forGood
	})
	await page.route(/\/assets\/.*\.js$/, route =>
		isGone ? route.fulfill({ status: 404, body: "" }) : route.fallback(),
	)

	return {
		undo: () => {
			isGone = false
		},
	}
}

const isDev = (page: Page) =>
	page.evaluate(() => document.querySelector('script[src^="/assets/"]') === null)

for (const { from, to, heading } of [
	{ from: "/", to: "/bestiary", heading: "Bestiary" },
	{ from: "/main-quests", to: "/main-quests/black-ops-7/kowakujo", heading: "Kowakujō" },
	{ from: "/maps", to: "/maps/terminus", heading: "Terminus Interactive Map" },
])
	test(`a tab left open on ${from} during a deploy still opens ${to}`, async ({ page }) => {
		await page.goto(from)
		test.skip(await isDev(page), "Dev has no built code files for a deploy to remove.")
		await expectHydrated(page)
		await deploy(page, { forGood: false })
		await page.locator(`a[href="${to}"]`).first().click()

		await expect(page).toHaveURL(to)
		await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeAttached()
	})

test("a page whose code stays missing says so, and opens on a retry once it's back", async ({
	page,
}) => {
	await page.goto("/")
	test.skip(await isDev(page), "Dev has no built code files for a deploy to remove.")
	await expectHydrated(page)

	// Offline, a reload would only lose the site.
	await page.evaluate(() =>
		Object.defineProperty(navigator, "onLine", { configurable: true, value: false }),
	)
	const { undo } = await deploy(page, { forGood: true })

	await page.locator('a[href="/bestiary"]').first().click()
	await expect(page.getByText("Oh no! Something went wrong!")).toBeVisible()

	undo()
	await page.getByRole("button", { name: "Try again" }).click()
	await expect(page.getByRole("heading", { name: "Bestiary", level: 1 })).toBeVisible()
})

test("leaving while a page's code loads isn't undone by a reload", async ({ page }) => {
	await page.goto("/")
	test.skip(await isDev(page), "Dev has no built code files for a deploy to remove.")
	await expectHydrated(page)

	const code = Promise.withResolvers<void>()
	const next = Promise.withResolvers<void>()

	await page.route(/\/assets\/.*\.js$/, async route => {
		await code.promise
		await route.fulfill({ status: 404, body: "" }).catch(() => undefined)
	})
	await page.route("**/privacy-policy", async route => {
		await next.promise
		await page.unroute(/\/assets\/.*\.js$/)
		await route.fallback()
	})

	await page.locator('a[href="/bestiary"]').first().click()
	const left = page.waitForRequest("**/privacy-policy")
	await page.evaluate(() => window.location.assign("/privacy-policy"))
	await left

	const documents: Array<string> = []
	page.on("request", request => {
		if (request.isNavigationRequest()) documents.push(request.url())
	})

	code.resolve()
	// Longer than a page's code is waited for.
	await page.waitForTimeout(1500)
	next.resolve()

	await expect(page).toHaveURL("/privacy-policy")
	expect(documents).toEqual([])
})
