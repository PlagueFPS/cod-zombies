import { test as base } from "@playwright/test"

/**
 * Playwright's `test`, with every request to another origin aborted. Built pages load AdSense, and
 * no test should wait on it or on anything else past the site.
 */
export const test = base.extend({
	context: async ({ context, baseURL }, use) => {
		const site = new URL(baseURL ?? "").origin

		await context.route(
			url => url.origin !== site,
			route => route.abort(),
		)
		await use(context)
	},
})

export { devices, expect, type Locator, type Page } from "@playwright/test"
