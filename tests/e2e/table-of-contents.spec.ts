import { expect, test } from "@playwright/test"
import { expectHydrated } from "./helpers/ui"

test.use({ viewport: { width: 390, height: 844 } })

test("opens the phone's table of contents on the section being read", async ({ page }) => {
	await page.goto("/main-quests/black-ops-6/the-tomb")
	await expectHydrated(page)
	await page.evaluate(() => {
		const headings = [...document.querySelectorAll("#body :is(h2, h3, h4)[id]")]
		window.scrollTo(0, (headings.at(-2)?.getBoundingClientRect().top ?? 0) + window.scrollY - 100)
	})

	const panel = page.locator("#guide-contents-panel")
	await expect(async () => {
		await expect(page.locator('#guide-contents [aria-current="location"]')).toHaveCount(1)
	}).toPass()
	await page.locator('button:has([role="progressbar"])').click()

	await expect(panel.locator('[aria-current="location"]')).toBeInViewport({ ratio: 1 })
})
