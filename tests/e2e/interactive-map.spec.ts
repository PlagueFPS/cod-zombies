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

	test("names each setting and its reset button, which resets only that setting", async ({
		page,
	}) => {
		await page.goto("/maps/totenreich")
		await expectInteractiveMapReady(page)
		await page.getByRole("button", { name: /^Map Settings/ }).click()

		const dialog = page.getByRole("dialog", { name: "Interactive Map Settings", exact: true })

		const resetButton = (setting: string) =>
			dialog.getByRole("button", { name: `Reset ${setting} to Default`, exact: true })

		const settingSwitch = (setting: string) =>
			dialog.getByRole("switch", { name: setting, exact: true })

		const iconSize = dialog.getByRole("slider", { name: "Icon Size", exact: true })
		const opacity = dialog.getByRole("slider", { name: "Opacity", exact: true })
		await iconSize.press("ArrowLeft")
		await opacity.press("ArrowLeft")
		await expect(iconSize).toHaveValue("28")
		await expect(opacity).toHaveValue("0.95")

		await resetButton("Icon Size").click()
		await expect(iconSize).toHaveValue("32")
		await expect(opacity).toHaveValue("0.95")
		await expect(resetButton("Icon Size")).toHaveCount(0)
		await resetButton("Opacity").click()
		await expect(opacity).toHaveValue("1")

		const popup = "Disable Popup Animation"
		await settingSwitch(popup).click()
		await expect(settingSwitch(popup)).toBeChecked()
		await resetButton(popup).click()
		await expect(settingSwitch(popup)).not.toBeChecked()
		await expect(resetButton(popup)).toHaveCount(0)

		const zoom = "Disable Zoom Animation"
		const flying = "Disable Flying Animation"
		await settingSwitch(zoom).click()
		await settingSwitch(flying).click()
		await expect(settingSwitch(zoom)).toBeChecked()
		await expect(settingSwitch(flying)).toBeChecked()

		await resetButton(zoom).click()
		await expect(settingSwitch(zoom)).not.toBeChecked()
		await expect(settingSwitch(flying)).toBeChecked()
		await expect(resetButton(zoom)).toHaveCount(0)
		await resetButton(flying).click()
		await expect(settingSwitch(flying)).not.toBeChecked()
	})
})
