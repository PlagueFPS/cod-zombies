import { Predicate } from "effect"
import { expectHydrated } from "./helpers/ui"
import { expect, type Locator, test } from "./test"

const captions = [
	"Core Foundry - in the corner next to the VS-Recon wall buy",
	"Dry Dock - behind the boat in the bottom right corner",
	"War Factory - in the corner just before heading into the admin room",
	"Fjord Road - at the end of the road",
] as const

test.beforeEach(async ({ page }) => {
	await page.goto("/main-quests/black-ops-7/totenreich", { waitUntil: "domcontentloaded" })
	await expect(page.getByRole("heading", { name: "Totenreich", exact: true })).toBeVisible({
		timeout: 15_000,
	})
	await expect(
		page.locator('[data-slot="carousel"]').first().getByRole("button", { name: "Next slide" }),
	).toBeEnabled({ timeout: 15_000 })
	await expectHydrated(page)
})

test("uses arrow keys immediately after expansion", async ({ page }) => {
	const carousel = page.locator('[data-slot="carousel"]').first()
	await carousel.getByRole("button", { name: captions[0] }).click()
	const dialog = page.getByRole("dialog", { name: "Image carousel" })
	await expect(dialog).toBeVisible()
	await expect(dialog.getByRole("button", { name: "Next slide" })).toBeEnabled()

	await page.keyboard.press("ArrowRight")
	await expect(dialog.getByRole("img", { name: captions[1], exact: true })).toBeInViewport({
		ratio: 0.999,
	})
	await page.keyboard.press("ArrowLeft")
	await expect(dialog.getByRole("img", { name: captions[0], exact: true })).toBeInViewport({
		ratio: 0.999,
	})

	// The last slide disables an arrow button, which must not take the keys with it.
	for (let slide = 0; slide < captions.length; slide++) await page.keyboard.press("ArrowRight")

	await expect(dialog.getByRole("button", { name: "Next slide" })).toBeDisabled()
	await page.keyboard.press("ArrowLeft")
	await expect(dialog.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
})

test("keeps the arrow keys after they reach either end", async ({ page }) => {
	const carousel = page.locator('[data-slot="carousel"]').first()

	/** Presses at a person's pace: the browser moves focus off a disabled button a frame later. */
	const pressTo = async (key: "ArrowLeft" | "ArrowRight", slides: ReadonlyArray<number>) => {
		for (const slide of slides) {
			await page.keyboard.press(key)
			await expect(
				carousel.getByRole("button", { name: `Slide ${slide} of ${captions.length}` }),
			).toHaveAttribute("aria-current", "true")
			await page.waitForTimeout(100)
		}
	}

	await carousel.getByRole("button", { name: "Next slide" }).click()
	await pressTo("ArrowRight", [3, 4, 4])
	await pressTo("ArrowLeft", [3, 2, 1, 1])
	await pressTo("ArrowRight", [2])
})

test("browses expanded slides and returns to the selected slide", async ({ page }, testInfo) => {
	const carousel = page.locator('[data-slot="carousel"]').first()
	await carousel.getByRole("button", { name: "Next slide" }).click()
	await expect(carousel.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await carousel.getByRole("button", { name: captions[1] }).click()

	const dialog = page.getByRole("dialog", { name: "Image carousel" })
	await expect(
		dialog.getByRole("group", { name: "Carousel slides" }).getByRole("button"),
	).toHaveCount(4)
	await expect(dialog.getByRole("img", { name: captions[1], exact: true })).toBeInViewport({
		ratio: 0.999,
	})
	await expect(dialog.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)

	await dialog.getByRole("button", { name: "Next slide" }).click()
	await expect(dialog.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await expect(dialog.getByRole("img", { name: captions[2], exact: true })).toBeInViewport({
		ratio: 0.999,
	})
	await page.keyboard.press("ArrowRight")
	await expect(dialog.getByRole("button", { name: "Slide 4 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await expect(dialog.getByRole("button", { name: "Next slide" })).toBeDisabled()
	await expect(dialog.getByRole("img", { name: captions[3], exact: true })).toBeInViewport({
		ratio: 0.999,
	})

	await dialog.getByRole("button", { name: "Previous slide" }).click()
	await expect(dialog.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await expect(dialog.getByRole("img", { name: captions[2], exact: true })).toBeInViewport({
		ratio: 0.999,
	})
	await page.screenshot({ path: testInfo.outputPath("expanded-carousel.png") })
	await page.keyboard.press("Escape")
	await expect(dialog).not.toBeVisible()
	await expect(carousel.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await expect(carousel.getByRole("button", { name: captions[2] })).toBeFocused()
})

test("reopens on the last expanded slide, jumps to another and closes from its image", async ({
	page,
}) => {
	const carousel = page.locator('[data-slot="carousel"]').first()
	await carousel.getByRole("button", { name: "Next slide" }).click()
	await expect(carousel.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await carousel.getByRole("button", { name: captions[1] }).click()

	const dialog = page.getByRole("dialog", { name: "Image carousel" })
	await dialog.getByRole("button", { name: "Next slide" }).click()
	await expect(dialog.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await page.keyboard.press("Escape")
	await expect(dialog).not.toBeVisible()

	await carousel.getByRole("button", { name: captions[2] }).click()
	await expect(dialog.getByRole("button", { name: "Slide 3 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await dialog.getByRole("button", { name: "Slide 1 of 4" }).click()
	await expect(dialog.getByRole("button", { name: "Slide 1 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await expect(dialog.getByRole("img", { name: captions[0], exact: true })).toBeInViewport({
		ratio: 0.999,
	})
	await dialog.getByRole("img", { name: captions[0], exact: true }).click()
	await expect(dialog).not.toBeVisible()
})

test("closes from the caption and backdrop while navigation keeps it open", async ({ page }) => {
	const carousel = page.locator('[data-slot="carousel"]').first()
	await carousel.getByRole("button", { name: captions[0] }).click()
	const dialog = page.getByRole("dialog", { name: "Image carousel" })
	await expect(dialog).toBeVisible()
	await dialog.locator("figcaption").filter({ hasText: captions[0] }).click()
	await expect(dialog).not.toBeVisible()

	await carousel.getByRole("button", { name: captions[0] }).click()
	await expect(dialog.getByRole("button", { name: "Next slide" })).toBeEnabled()
	await dialog.getByRole("button", { name: "Next slide" }).click()
	await expect(dialog.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
		"aria-current",
		"true",
	)
	await page.mouse.click(8, 8)
	await expect(dialog).not.toBeVisible()
})

test("keeps standalone images independent of carousel expansion", async ({ page }) => {
	await page.getByRole("button", { name: "Crane Button" }).click()
	const dialog = page.getByRole("dialog", { name: "Crane Button" })
	await expect(dialog).toBeVisible()
	await expect(dialog.getByRole("button", { name: "Next slide" })).toHaveCount(0)
	await dialog.locator("img").click()
	await expect(dialog).not.toBeVisible()
})

test.describe("touch navigation", () => {
	test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

	test("swipes between expanded images on a phone", async ({
		page,
		context,
		browserName,
	}, testInfo) => {
		test.skip(browserName !== "chromium", "Multi-touch needs the Chrome DevTools Protocol")
		const carousel = page.locator('[data-slot="carousel"]').first()
		await expect(carousel.getByRole("button", { name: "Next slide" })).toBeEnabled()
		await carousel.getByRole("button", { name: captions[0] }).tap()
		const dialog = page.getByRole("dialog", { name: "Image carousel" })
		await expect(dialog.getByRole("button", { name: "Slide 1 of 4" })).toHaveAttribute(
			"aria-current",
			"true",
		)
		await expect(dialog.getByRole("button", { name: "Previous slide" })).toBeDisabled()

		const viewport = await dialog.boundingBox()

		if (!(Predicate.isNotNullish(viewport) && Predicate.isTruthy(viewport)))
			throw new Error("Expanded carousel has no visible viewport")

		const session = await context.newCDPSession(page)
		const startX = viewport.x + viewport.width * 0.8
		const y = viewport.y + viewport.height / 2

		await session.send("Input.dispatchTouchEvent", {
			type: "touchStart",
			touchPoints: [{ x: startX, y }],
		})

		for (let step = 1; step <= 10; step++) {
			await session.send("Input.dispatchTouchEvent", {
				type: "touchMove",
				touchPoints: [{ x: startX - viewport.width * 0.06 * step, y }],
			})
		}

		await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
		await session.detach()

		await expect(dialog.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
			"aria-current",
			"true",
		)
		await expect(dialog.getByRole("img", { name: captions[1], exact: true })).toBeInViewport({
			ratio: 0.999,
		})
		await page.screenshot({ path: testInfo.outputPath("expanded-carousel-mobile.png") })
		await dialog.getByRole("img", { name: captions[1], exact: true }).tap()
		await expect(dialog).toHaveCount(0)
		await expect(carousel.getByRole("button", { name: "Slide 2 of 4" })).toHaveAttribute(
			"aria-current",
			"true",
		)
	})
})

test("keeps the arrows in the middle of the picture", async ({ page }) => {
	const carousel = page.locator('[data-slot="carousel"]').first()
	const dialog = page.getByRole("dialog", { name: "Image carousel" })

	const expectCentered = async (place: Locator) => {
		const middleOf = async (item: Locator) => {
			const box = await item.boundingBox()

			return (box?.y ?? 0) + (box?.height ?? 0) / 2
		}

		const arrow = place.getByRole("button", { name: "Next slide" })

		await expect
			.poll(async () =>
				Math.abs((await middleOf(arrow)) - (await middleOf(place.getByRole("img").first()))),
			)
			.toBeLessThan(1)
	}

	await expectCentered(carousel)
	await carousel.getByRole("button", { name: captions[0] }).click()
	await expect(dialog).toBeVisible()
	await expectCentered(dialog)
})
