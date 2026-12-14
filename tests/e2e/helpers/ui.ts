import { expect, type Page } from "@playwright/test"

export async function expectInteractiveMapReady(page: Page) {
	// The server draws the page, and it takes presses once the browser has measured itself.
	await expect(page.locator('[data-slot="map-page"][data-ready]')).toBeVisible({ timeout: 15_000 })
	await expect(page.getByRole("button", { name: "Hide All Markers" })).toBeVisible()
}

/** Waits until the page takes presses. The server draws it before its code has loaded. */
export async function expectHydrated(page: Page) {
	await page.waitForFunction(() => performance.getEntriesByName("hydrated").length > 0)
}
