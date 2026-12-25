import { expectHydrated } from "./helpers/ui"
import { expect, test } from "./test"

const guides = [
	{
		listing: "/main-quests",
		guide: "/main-quests/black-ops-7/kowakujo",
		title: "Kowakujō",
	},
	{
		listing: "/main-quests?game=wwii",
		guide: "/main-quests/wwii/the-final-reich",
		title: "WWII",
	},
	{
		listing: "/side-quests?map=shadows-of-evil",
		guide: "/side-quests/black-ops-3/shadows-of-evil/free-500-points",
		title: "Shadows of Evil",
	},
]

for (const { listing, guide, title } of guides) {
	test(`shows ${title} while ${guide} loads`, async ({ page }) => {
		const { promise: released, resolve: release } = Promise.withResolvers<void>()

		// Every guide loads through this module, which the listing never needs. It is
		// `src/guides/load-guide.ts` in dev and a hashed `load-guide-*.js` chunk in a build.
		await page.route("**/load-guide*", async route => {
			await released
			await route.continue()
		})

		await page.goto(listing, { waitUntil: "networkidle" })
		await expectHydrated(page)
		await page.locator(`a[href="${guide}"]`).first().click()

		// Only the loader is aria-busy, so the breadcrumbs below belong to it.
		await expect(page.locator('[aria-busy="true"]')).toBeVisible({ timeout: 15_000 })
		await expect(
			page
				.getByRole("navigation", { name: "breadcrumb" })
				.getByRole("link", { name: title, exact: true }),
		).toBeVisible()

		release()
		await expect(page.locator("#body")).toBeVisible({ timeout: 15_000 })
	})
}
