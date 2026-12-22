import { expectHydrated } from "./helpers/ui"
import { expect, test } from "./test"

/** One page of each kind. The first guide has carousels and a solver. */
const pages = [
	"/",
	"/main-quests",
	"/main-quests/black-ops-6/citadelle-des-morts",
	"/main-quests/black-ops-6/terminus",
	"/side-quests",
	"/side-quests?map=shadows-of-evil",
	"/side-quests/black-ops-3/shadows-of-evil/free-500-points",
	"/relics",
	"/bestiary",
	"/maps",
	"/maps/terminus",
	"/privacy-policy",
	"/newsletter/unsubscribe",
]

for (const path of pages) {
	test(`${path} preloads the code it starts with, and no other`, async ({ page }) => {
		const response = await page.goto(path)
		const html = (await response?.text()) ?? ""
		const entry = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1]

		test.skip(entry === undefined, "Dev bundles nothing, so it has nothing to preload.")
		await expectHydrated(page)

		const listed = /of "(assets\/[^"]+)"\.split/.exec(html)?.[1]?.split(",") ?? []

		const loaded = await page.evaluate(() => {
			const hydrated = performance.getEntriesByName("hydrated")[0]?.startTime ?? 0

			return performance
				.getEntriesByType("resource")
				.flatMap(({ name, startTime }) =>
					/\/assets\/.*\.js$/.test(name) && startTime < hydrated ? [new URL(name).pathname] : [],
				)
		})

		const preloaded = listed.map(file => `/${file}`)

		expect([...new Set(loaded)].filter(file => file !== entry).sort()).toEqual(preloaded.sort())
	})
}
