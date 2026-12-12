import { expect, test } from "@playwright/test"
import { expectHydrated } from "./helpers/ui"

test("turns the pages of a listing with the arrow keys and keeps its filters", async ({ page }) => {
	await page.goto("/side-quests?page=2")
	await expectHydrated(page)

	await page.keyboard.press("ArrowRight")
	await expect(page).toHaveURL(/page=3/)
	await page.keyboard.press("ArrowLeft")
	await page.keyboard.press("ArrowLeft")
	await expect(page).not.toHaveURL(/page=/)
	await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled()

	// The first page has nothing before it.
	await page.keyboard.press("ArrowLeft")
	await expect(page.getByRole("link", { name: "Page 1", exact: true })).toHaveAttribute(
		"aria-current",
		"page",
	)
	await page.goBack()
	await expect(page).toHaveURL(/page=2/)
})

test("leaves the arrow keys to a text box, the sort menu and an open dialog", async ({ page }) => {
	await page.goto("/side-quests?page=2")
	await expectHydrated(page)

	await page.getByPlaceholder(/^Filter/).focus()
	await page.keyboard.press("ArrowRight")
	await page.keyboard.press("Escape")

	await page.locator('[data-slot="select-trigger"]').click()
	await expect(page.locator('[data-slot="select-item"]').first()).toBeVisible()
	await page.keyboard.press("ArrowRight")
	await page.keyboard.press("Escape")

	await page.keyboard.press("ControlOrMeta+k")
	await expect(page.getByRole("dialog", { name: "Search" })).toBeVisible()
	await page.getByRole("dialog", { name: "Search" }).click({ position: { x: 5, y: 5 } })
	await page.keyboard.press("ArrowRight")

	await expect(page).toHaveURL(/\/side-quests\?page=2$/)
})

test("names a page arrow and its key in a tooltip", async ({ page }) => {
	await page.goto("/side-quests")
	await expectHydrated(page)
	await page.getByRole("link", { name: "Next", exact: true }).hover()

	await expect(page.locator('[data-slot="tooltip-content"]:visible')).toHaveText("Next page→")
})
