import { Array as Arr, Order } from "effect"
import { expectHydrated } from "./helpers/ui"
import { expect, type Locator, type Page, test } from "./test"

interface DrawnFrame {
	readonly opacity: number
	readonly left: number
	readonly top: number
}

/** What each frame shows of an open popup, from the press that closes it until it's gone. */
const framesOfClosing = async (popup: Locator, close: () => Promise<void>) => {
	await popup.evaluate(async node => {
		for (const animation of node.getAnimations({ subtree: true }))
			await animation.finished.catch(() => null)
	})

	const frames = await popup.evaluateHandle(node => {
		const drawn: Array<DrawnFrame> = []

		const record = () => {
			if (!node.isConnected || !node.checkVisibility()) return
			const { left, top } = node.getBoundingClientRect()

			drawn.push({ opacity: Number(getComputedStyle(node).opacity), left, top })
			requestAnimationFrame(record)
		}

		record()

		return drawn
	})

	await close()
	await expect(popup).toBeHidden()

	return frames.jsonValue()
}

const pressEscape = (page: Page) => () => page.keyboard.press("Escape")

const expectOnlyFades = (frames: ReadonlyArray<DrawnFrame>) => {
	const opacities = Arr.map(frames, frame => frame.opacity)

	expect(opacities).toEqual(Arr.sort(opacities, Order.flip(Order.Number)))
}

test.describe("closing a popup never shows it again", () => {
	test("dialog", async ({ page }) => {
		await page.goto("/")
		await expectHydrated(page)
		await page
			.getByRole("button", { name: /feedback/i })
			.first()
			.click()
		const dialog = page.getByRole("dialog")
		await expect(dialog).toBeVisible()
		expectOnlyFades(await framesOfClosing(dialog, pressEscape(page)))
	})

	test("filter list", async ({ page }) => {
		await page.goto("/side-quests")
		await expectHydrated(page)
		await page.getByRole("combobox", { name: /^Filter/ }).click()
		const list = page.getByRole("listbox").locator("..").filter({ visible: true })
		await expect(list).toBeVisible()
		expectOnlyFades(await framesOfClosing(list, pressEscape(page)))
	})

	test("tooltip", async ({ page }) => {
		await page.goto("/maps/totenreich")
		await expectHydrated(page)
		await page.getByRole("button", { name: "Zoom In" }).hover()
		const tooltip = page.locator('[data-slot="tooltip-content"]').filter({ visible: true })
		await expect(tooltip).toBeVisible()
		expectOnlyFades(await framesOfClosing(tooltip, () => page.mouse.move(700, 500)))
	})
})

test("keeps the sort menu in place while it closes", async ({ page }) => {
	await page.goto("/side-quests")
	await expectHydrated(page)
	await page.getByRole("combobox", { name: "Sort by" }).click()
	const menu = page.locator('[data-slot="select-content"]')
	await expect(menu).toBeVisible()
	const open = await menu.boundingBox()
	const frames = await framesOfClosing(menu, pressEscape(page))

	for (const { left, top } of frames) {
		expect(Math.abs(left - (open?.x ?? 0))).toBeLessThan(2)
		expect(Math.abs(top - (open?.y ?? 0))).toBeLessThan(2)
	}
})

test("gives a tip under the title room for its text", async ({ page }) => {
	await page.goto("/main-quests/black-ops-6/the-tomb")
	await expectHydrated(page)
	await page
		.getByRole("button", { name: /^Est. completion/ })
		.first()
		.hover()
	const tip = page.getByRole("dialog", { name: "Completion time" })
	await expect(tip).toBeVisible()
	expect((await tip.boundingBox())?.width).toBeGreaterThan(250)
})
