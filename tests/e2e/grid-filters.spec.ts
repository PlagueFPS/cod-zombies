import { expect, test } from "@playwright/test"

test("names each filter chip's remove button and removes only that filter", async ({ page }) => {
	await page.goto(`/main-quests?game=${encodeURIComponent('["black-ops-7","black-ops-6"]')}`)

	const filter = page.getByRole("combobox", {
		name: "Filter: Game, Difficulty, Completion Time",
	})

	await expect
		.poll(
			() =>
				filter.evaluate(element =>
					// oxlint-disable-next-line effecttsgo/prefer-effect-record, effecttsgo/prefer-effect-array, effecttsgo/prefer-effect-string -- Playwright serializes this callback into the browser without module imports.
					Object.keys(element).some(key => key.startsWith("__reactProps$")),
				),
			{ timeout: 20_000 },
		)
		.toBe(true)

	const removeBlackOps7 = page.getByRole("button", { name: "Remove Black Ops 7", exact: true })
	const removeBlackOps6 = page.getByRole("button", { name: "Remove Black Ops 6", exact: true })
	await expect(removeBlackOps6).toBeVisible()
	await removeBlackOps7.click()
	await expect(removeBlackOps7).toHaveCount(0)
	await expect(removeBlackOps6).toBeVisible()
	await expect(page).not.toHaveURL(/black-ops-7/)
	await expect(page).toHaveURL(/black-ops-6/)

	await filter.press("Backspace")
	await expect(removeBlackOps6).toHaveCount(0)
	await expect(page).not.toHaveURL(/black-ops-6/)
})
