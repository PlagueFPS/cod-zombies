import { expect, test } from "@playwright/test"
import { expectInteractiveMapReady } from "./helpers/ui"

test("keeps every filter change when several come at once", async ({ page }) => {
	await page.goto("/maps/totenreich")
	await expectInteractiveMapReady(page)

	const filter = (name: string) => page.getByRole("switch", { name, exact: true })

	// Pressed in one go, before the page can draw the first change.
	await page.evaluate(() => {
		for (const id of ["door-buy-filter", "arsenal-filter"]) document.getElementById(id)?.click()
	})

	await expect(filter("Door Buy")).not.toBeChecked()
	await expect(filter("Arsenal")).not.toBeChecked()

	await page.getByRole("button", { name: "Hide All Markers" }).click()
	await filter("Door Buy").click()
	await expect(filter("Door Buy")).toBeChecked()
	await expect(filter("Arsenal")).not.toBeChecked()
})
