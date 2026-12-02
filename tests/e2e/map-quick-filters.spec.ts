import { expect, test } from "@playwright/test"
import { expectInteractiveMapReady } from "./helpers/ui"

test("keeps quick map filter changes while the server is slow", async ({ page }) => {
	await page.goto("/maps/totenreich")
	await expectInteractiveMapReady(page)

	// Never answered, so a change that waits for the server never shows.
	await page.route("**/_serverFn/**", () => {})

	const doorBuy = page.getByRole("switch", { name: "Door Buy", exact: true })
	const arsenal = page.getByRole("switch", { name: "Arsenal", exact: true })

	await doorBuy.click()
	await arsenal.click()
	await expect(doorBuy).not.toBeChecked()
	await expect(arsenal).not.toBeChecked()

	await page.getByRole("button", { name: "Hide All Markers" }).click()
	await doorBuy.click()
	await expect(doorBuy).toBeChecked()
	await expect(arsenal).not.toBeChecked()
})
