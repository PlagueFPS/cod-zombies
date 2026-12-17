import { Array as Arr } from "effect"
import { expectHydrated } from "./helpers/ui"
import { expect, type Page, test } from "./test"

const portrait = (page: Page) => page.getByRole("img", { name: "Hellhound image" })

test("fades an image in once it has loaded, even before the page's code runs", async ({ page }) => {
	const sent = Promise.withResolvers<void>()

	// Without its code, as on a slow connection, so only what the server sent can show the image.
	await page.route("**/entry.client*", route => route.abort())
	await page.route("**/zombies/hellhound*", async route => {
		await sent.promise
		await route.continue()
	})
	await page.goto("/bestiary/hellhound", { waitUntil: "commit" })
	await expect(portrait(page)).toHaveCSS("opacity", "0.01")

	sent.resolve()
	await expect(portrait(page)).toHaveCSS("opacity", "1")
})

test.describe("without scripts", () => {
	test.use({ javaScriptEnabled: false })

	test("shows images", async ({ page }) => {
		await page.goto("/bestiary/hellhound")
		await expect(portrait(page)).toHaveCSS("opacity", "1")
	})
})

test.describe("from a listing card to its guide", () => {
	// At this width the card draws the 384px file and the guide's image the original.
	test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })

	const guide = "/main-quests/black-ops-7/rex-infernus"

	const card = (page: Page) =>
		page.getByRole("img", { name: "Rex Infernus map image", exact: true }).first()

	const hero = (page: Page) => page.locator('main figure:has(img[fetchpriority="high"])')

	/** Shows the card, then opens its guide and holds the guide's larger image back until `send`. */
	const openGuide = async (page: Page) => {
		const { promise, resolve: send } = Promise.withResolvers<void>()

		await page.route("**/maps/rex-infernus-v1{,-1200}.webp", async route => {
			await promise
			await route.continue()
		})
		await page.goto("/main-quests")
		await expectHydrated(page)
		await expect(card(page)).toHaveCSS("opacity", "1")
		await expect(card(page)).toHaveJSProperty("naturalWidth", 384)

		const shownCards = await page
			.getByRole("img", { name: / map image$/ })
			.evaluateAll((images: Array<HTMLImageElement>) => {
				const names: Array<string> = []

				for (const image of images)
					if (image.complete && image.naturalWidth > 0) names.push(image.alt)

				return names
			})

		await page.locator(`a[href="${guide}"]`).first().click()
		await expect(hero(page)).toBeAttached()

		return { send, shownCards }
	}

	test("shows a spinner while the guide's larger file loads", async ({ page }) => {
		const { send } = await openGuide(page)

		// Again, as the first time the card may leave the page only after the guide's image is on it.
		await page.goBack()
		await expect(card(page)).toBeVisible()
		await page.goForward()

		const image = hero(page).locator("img")
		const spinner = hero(page).locator("> [aria-hidden]").first()

		await expect(spinner).toHaveCSS("opacity", "1")
		await expect(spinner).toBeVisible()
		await expect(image).toHaveCSS("opacity", "0.01")

		send()
		await expect(image).toHaveCSS("opacity", "1")
		await expect(spinner).toBeHidden()
	})

	test("fades in the guide's image, but not the cards on the way back", async ({ page }) => {
		const { send, shownCards } = await openGuide(page)

		const faded = await page.evaluateHandle(() => {
			const names: Array<string> = []

			document.addEventListener("transitionrun", ({ target, propertyName }) => {
				if (target instanceof HTMLImageElement && propertyName === "opacity") names.push(target.alt)
			})

			return names
		})

		send()
		await expect(hero(page).locator("img")).toHaveCSS("opacity", "1")
		expect(await faded.jsonValue()).toContain("Rex Infernus")

		await page.goBack()
		await expect(card(page)).toHaveCSS("opacity", "1")
		expect(shownCards).toContain("Rex Infernus map image")

		expect(Arr.intersection(shownCards, await faded.jsonValue())).toEqual([])
	})
})
