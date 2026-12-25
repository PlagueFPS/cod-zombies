import { Array as Arr } from "effect"
import { expectHydrated } from "./helpers/ui"
import { devices, expect, type Page, test } from "./test"

const lists = [
	{ list: "/main-quests", page: "main-quest" },
	{ list: "/side-quests", page: "side-quest" },
	{ list: "/relics", page: "relic" },
	{ list: "/bestiary", page: "zombie" },
	{ list: "/maps", page: "map" },
]

/** Whether the code of a page has loaded, in a build as in dev. The icon `map` isn't a page. */
const hasLoaded = async (page: Page, name: string) => {
	const file = new RegExp(`/(assets|pages(/zombie)?)/${name}(-[\\w-]{8})?\\.(js|ts)`)

	const urls = await page.evaluate(() => {
		const urls = []

		for (const { name } of performance.getEntriesByType("resource")) urls.push(name)

		return urls
	})

	return Arr.some(urls, url => file.test(url))
}

test.describe("on a phone", () => {
	const { viewport, hasTouch } = devices["iPhone 12 Pro"]

	test.use({ viewport, hasTouch })

	// Firefox and WebKit report hover on a computer, even with touch.
	test.skip(({ browserName }) => browserName !== "chromium", "Only Chromium can act as a phone")
	test.use({ isMobile: true })

	for (const { list, page: name } of lists) {
		test(`${list} loads what its items share before a tap`, async ({ page }) => {
			await page.goto(list)
			await expectHydrated(page)
			await expect.poll(() => hasLoaded(page, name)).toBe(true)
		})
	}
})
