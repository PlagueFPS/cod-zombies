import { expectHydrated } from "./helpers/ui"
import { expect, test } from "./test"

test.describe("forms", () => {
	test("surfaces newsletter validation for invalid input", async ({ page }) => {
		await page.goto("/newsletter/unsubscribe/")

		const form = page.locator("main form")
		await expectHydrated(page)
		await expect(page.getByRole("heading", { name: "Unsubscribe from Newsletter" })).toBeVisible()

		const emailInput = form.getByPlaceholder("you@example.com")
		await emailInput.fill("not-an-email")
		await form.getByRole("button", { name: "Send Unsubscribe Link" }).click()

		await expect(emailInput).toHaveAttribute("aria-invalid", "true")
		await expect
			.poll(() => emailInput.evaluate((input: HTMLInputElement) => input.validationMessage))
			.toContain("email")
	})

	test("submits the newsletter form with valid input", async ({ page }) => {
		await page.goto("/")

		const form = page.locator("footer form")
		await expectHydrated(page)
		await form.getByPlaceholder("you@example.com").fill("reader@example.com")
		await form.getByRole("button", { name: "Subscribe" }).click()

		await expect(page.getByText("We've received your request", { exact: true })).toBeVisible()
		await expect(
			page.getByText(
				"If this email isn't already subscribed a verification link will be sent to your inbox.",
				{ exact: true },
			),
		).toBeVisible()
		await expect(form.getByPlaceholder("you@example.com")).toHaveValue("")
	})
	test("acknowledges an unsubscribe request neutrally", async ({ page }) => {
		await page.goto("/newsletter/unsubscribe/")
		const form = page.locator("main form")
		await expectHydrated(page)
		await form.getByPlaceholder("you@example.com").fill("reader@example.com")
		await form.getByRole("button", { name: "Send Unsubscribe Link" }).click()
		await expect(page.getByText("We've received your request", { exact: true })).toBeVisible()
		await expect(
			page.getByText(
				"If this email is already subscribed a verification link will be sent to your inbox.",
				{ exact: true },
			),
		).toBeVisible()
	})

	test("gives focus back to the button that opened a form", async ({ page }) => {
		await page.goto("/")
		await expectHydrated(page)
		// An open dialog hides the page behind it from assistive technology, and so from role lookups.
		const button = page.getByRole("button", { name: "Contact Us", includeHidden: true })
		await button.click()
		await expect(page.getByRole("dialog", { name: /contact/i })).toBeVisible()
		await expect(button).toHaveAttribute("aria-expanded", "true")
		await page.keyboard.press("Escape")

		await expect(button).toBeFocused()
		await expect(button).toHaveAttribute("aria-expanded", "false")
	})
})
