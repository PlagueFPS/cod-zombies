import { expect, test } from "@playwright/test"

const GUIDE = "/main-quests/black-ops-4/dead-of-the-night"

test.beforeEach(async ({ page }) => {
	// The video thumbnails and player come from YouTube, which a test must not wait on.
	await page.route(/youtube|ytimg/, route => route.fulfill({ status: 204 }))
	await page.goto(GUIDE)
})

test("the server renders the whole guide", async ({ page }) => {
	await expect(page.locator("h1")).toHaveText("Dead of the Night")
	await expect(page.locator("#body h4")).toHaveCount(17)
	await expect(page.locator("#body figure img")).toHaveCount(150)
	await expect(page.locator("#body .guide-carousel")).toHaveCount(28)
	await expect(page.locator("#body .guide-tip")).toHaveCount(59)
	await expect(page.getByText(/\[MISSING_/)).toHaveCount(0)
})

test("a contents link goes to its section", async ({ page }) => {
	await page
		.getByRole("navigation", { name: "On this page" })
		.getByRole("link", { name: "Credits" })
		.click()

	await expect(page).toHaveURL(/#credits$/)
	await expect(page.locator("#credits")).toBeInViewport()
})

test("hovering a perk opens its card", async ({ page }) => {
	const trigger = page.locator(".guide-tip", { hasText: "Dying Wish" }).first()
	const card = page.locator("#guide-tip")

	// Hovering before hydration does nothing, so it retries until the page answers.
	await expect(async () => {
		await page.mouse.move(0, 0)
		await trigger.hover()
		await expect(card).toBeVisible({ timeout: 1000 })
	}).toPass()

	await expect(card).toContainText("MODIFIER:")
	await page.keyboard.press("Escape")
	await expect(card).toBeHidden()
})

test("an image opens full size and closes on click", async ({ page }) => {
	const image = page.locator("#body figure button").first()
	const viewer = page.getByRole("dialog")

	await expect(async () => {
		await image.click()
		await expect(viewer).toBeVisible({ timeout: 1000 })
	}).toPass()

	await viewer.getByRole("button", { name: "Close" }).click()
	await expect(viewer).toBeHidden()
	await expect(image).toBeFocused()
})

test("a carousel's arrow shows its next image", async ({ page }) => {
	const carousel = page.locator(".guide-carousel").first()
	const track = carousel.locator(".guide-carousel-track")

	await carousel.scrollIntoViewIfNeeded()

	await expect(async () => {
		await carousel.getByRole("button", { name: "Next image" }).click()
		await expect
			.poll(() => track.evaluate(node => node.scrollLeft), { timeout: 1000 })
			.toBeGreaterThan(0)
	}).toPass()
})

test("a video loads only when played", async ({ page }) => {
	const play = page.getByRole("button", { name: "Play the video guide" }).first()

	await expect(page.locator("#body iframe")).toHaveCount(0)

	await expect(async () => {
		await play.click()
		await expect(page.locator("#body iframe")).toHaveCount(1, { timeout: 1000 })
	}).toPass()
})
