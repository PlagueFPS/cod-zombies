import { expect, test } from "@playwright/test"
import { chooseSelectOption, expectInteractiveMapReady } from "./helpers/ui"

test.describe("interactive map", () => {
	test("toggles marker filters and switches layers", async ({ page }) => {
		await page.goto("/maps/totenreich")

		await expectInteractiveMapReady(page)

		await page.getByRole("button", { name: "Hide All Markers" }).click()
		await expect(page).toHaveURL(/exclude=/)

		await page.getByRole("button", { name: "Show All Markers" }).click()
		await expect(page).not.toHaveURL(/exclude=/)

		const doorBuy = page.getByRole("switch", { name: "Door Buy", exact: true })
		await doorBuy.click()
		await expect(page).toHaveURL(/exclude=.*door-buy/)
		await expect(doorBuy).not.toBeChecked()
		await page.getByText("Door Buy", { exact: true }).click()
		await expect(doorBuy).toBeChecked()

		await chooseSelectOption(page, "Eidskallen", "Boss Fight Arena")
		await expect(page).toHaveURL(/layer=.*boss-fight-arena/)
		await expect(page.getByText("Current Layer")).toBeVisible()
	})

	test("shows the current map's title in the map menu and selects it", async ({ page }) => {
		await page.goto("/maps/kowakujo")

		await expectInteractiveMapReady(page)

		const currentMap = page.locator('[data-slot="select-value"]').first()
		await expect(currentMap).toHaveText("Kowakujō")

		await currentMap.click()
		await expect(page.getByRole("option", { selected: true })).toHaveText("Kowakujō")
	})
})
