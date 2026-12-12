import { expect, test } from "@playwright/test"
import { expectHydrated } from "./helpers/ui"

test("opens a result whose whole title was typed", async ({ page }) => {
	await page.goto("/")
	await expectHydrated(page)
	await page.keyboard.press("ControlOrMeta+k")
	await page.getByRole("combobox", { name: "Search" }).fill("The Frozen Dawn")
	await expect(page.getByRole("option", { name: "The Frozen Dawn", exact: true })).toBeVisible()
	await page.keyboard.press("Enter")

	await expect(page).toHaveURL(/\/main-quests\/wwii\/the-frozen-dawn$/)
	await expect(page.getByRole("dialog")).toHaveCount(0)
})

for (const query of ["", "Totenreich"])
	test(`closes with Escape after typing "${query}"`, async ({ page }) => {
		await page.goto("/")
		await expectHydrated(page)
		await page.keyboard.press("ControlOrMeta+k")
		const box = page.getByRole("combobox", { name: "Search" })
		await box.fill(query)
		await page.keyboard.press("Escape")

		await expect(page.getByRole("dialog")).toHaveCount(0)
		await page.keyboard.press("ControlOrMeta+k")
		await expect(box).toHaveValue("")
	})

test("opens a map's marker whose whole name was typed", async ({ page }) => {
	await page.goto("/maps/terminus")
	await expectHydrated(page)
	const search = page.getByRole("combobox", { name: "Search areas and markers" })
	await search.fill("Juggernog")
	await page
		.getByRole("option", { name: /Juggernog/ })
		.first()
		.click()
	const popup = page.locator("#map-marker-popup")
	await expect(popup).toBeVisible()
	const name = await search.inputValue()
	await page.keyboard.press("Escape")
	await expect(popup).toHaveCount(0)
	await page.getByRole("button", { name: "Clear search" }).click()
	await search.fill(name)
	await page.getByRole("option", { name, exact: true }).click()

	await expect(popup).toBeVisible()
})

test("finds a map's markers while its area names are hidden", async ({ page }) => {
	await page.goto("/maps/terminus?exclude=label")
	await expectHydrated(page)
	await page.getByRole("combobox", { name: "Search areas and markers" }).fill("Juggernog")

	await expect(page.getByRole("option", { name: /Juggernog/ }).first()).toBeVisible()
})

test.describe("on a phone", () => {
	test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

	test("opens the tapped one of two results with the same title", async ({ page }) => {
		await page.goto("/")
		await expectHydrated(page)
		await page.getByRole("button", { name: /^Search/ }).tap()
		await page.getByRole("combobox", { name: "Search" }).fill("Vending Machine")
		const options = page.getByRole("option", { name: "Vending Machine", exact: true })
		await expect(options.nth(1)).toBeVisible()
		await options.nth(1).tap()
		await expect(page).toHaveURL(/vending-machine/)
		const second = page.url()

		await page.goto("/")
		await expectHydrated(page)
		await page.getByRole("button", { name: /^Search/ }).tap()
		await page.getByRole("combobox", { name: "Search" }).fill("Vending Machine")
		await options.first().tap()
		await expect(page).toHaveURL(/vending-machine/)
		expect(page.url()).not.toBe(second)
	})
})
