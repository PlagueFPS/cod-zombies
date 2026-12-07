import { expect, test, type Page } from "@playwright/test"

const open = async (page: Page, path = "/maps/terminus") => {
	await page.goto(path)
	// DriveMap writes the stage transform once it mounts, so this marks hydration.
	await page.locator(".map-stage[style*='transform']").waitFor()
}

const viewport = (page: Page) => page.locator(".map-viewport")

const popup = (page: Page) => page.locator("#map-marker-popup")

/** The view the page's model holds, which the server and each settle write as CSS variables. */
const modelView = (page: Page) =>
	viewport(page).evaluate(node => {
		const read = (name: string) => Number(getComputedStyle(node).getPropertyValue(name))

		return { x: read("--map-x"), y: read("--map-y"), scale: read("--map-scale") }
	})

/** The scale the map shows right now, mid-gesture included. */
const liveScale = (page: Page) =>
	page
		.locator(".map-stage")
		.evaluate(node => Number(/scale\(([^)]+)\)/.exec(node.getAttribute("style") ?? "")?.[1]))

const liveTransform = (page: Page) =>
	page.locator(".map-stage").evaluate(node => node.getAttribute("style"))

/**
 * Ids of marker buttons well inside the viewport, so a click can't scroll the map. With
 * `below`, only those under the center, where an open popup above the center can't cover them.
 */
const visibleMarkers = (page: Page, below = false) =>
	page.evaluate(below => {
		const box = document.querySelector(".map-viewport")!.getBoundingClientRect()

		return [...document.querySelectorAll<HTMLButtonElement>("button.map-marker")].flatMap(
			button => {
				const rect = button.getBoundingClientRect()

				const usable =
					rect.left > box.left + 200 &&
					rect.right < box.right - 200 &&
					rect.top > box.top + 150 &&
					rect.bottom < box.bottom - 150 &&
					(!below || rect.top > box.top + box.height / 2 + 40) &&
					// Not covered by a neighboring marker.
					document
						.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
						?.closest("button") === button

				return usable ? [button.id] : []
			},
		)
	}, below)

/** A point on the map with no marker under it. */
const emptyPoint = (page: Page) =>
	page.evaluate(() => {
		const box = document.querySelector(".map-viewport")!.getBoundingClientRect()

		for (let y = box.top + 200; y < box.bottom - 200; y += 17)
			for (let x = box.left + 250; x < box.right - 250; x += 23)
				if (document.elementFromPoint(x, y)?.closest("button") === null) return { x, y }

		throw new Error("no empty point")
	})

test.describe("behavior", () => {
	test("dragging with a mouse pans the map and selects nothing", async ({ page }) => {
		await open(page)
		const before = await modelView(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.mouse.move(x + 200, y + 100, { steps: 10 })
		await page.mouse.up()

		await expect.poll(async () => (await modelView(page)).x).toBeLessThan(before.x - 100)
		expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe("")
	})

	test("the wheel zooms the map", async ({ page }) => {
		await open(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.wheel(0, -400)

		await expect.poll(async () => (await modelView(page)).scale).toBeGreaterThan(1.5)
	})

	test("clicking a marker opens its popup, and another marker switches to it", async ({ page }) => {
		await open(page)
		const [first] = await visibleMarkers(page)

		await page.locator(`[id="${first}"]`).click()
		await expect(popup(page)).toBeVisible()
		const firstTitle = await popup(page).getByRole("heading").textContent()
		const [second] = await visibleMarkers(page, true)

		await page.locator(`[id="${second}"]`).click()
		await expect(popup(page).getByRole("heading")).not.toHaveText(firstTitle ?? "")
		await expect(page.locator(`[id="${second}"]`)).toHaveAttribute("aria-expanded", "true")

		await page.keyboard.press("Escape")
		await expect(popup(page)).toBeHidden()
	})

	test("the layer switcher links to the other layer", async ({ page }) => {
		await open(page, "/maps/astra-malorum")
		await page.getByRole("link", { name: "Mars" }).click()

		await expect(page).toHaveURL(/\/maps\/astra-malorum\/mars$/)
		await expect(page).toHaveTitle(/Mars/)
	})

	test("map pages return 200, and unknown maps or layers 404", async ({ request }) => {
		const status = async (path: string) => (await request.get(path)).status()

		expect(await status("/maps/terminus")).toBe(200)
		expect(await status("/maps/astra-malorum/mars")).toBe(200)
		expect(await status("/maps/nope")).toBe(404)
		expect(await status("/maps/terminus/nope")).toBe(404)
		// The first layer lives at the map's own URL only.
		expect(await status("/maps/astra-malorum/main-map")).toBe(404)
	})

	test("zooming in loads the tiles on screen", async ({ page }) => {
		await open(page, "/maps/astra-malorum")
		await viewport(page).focus()
		await page.keyboard.press("+")

		await expect.poll(() => page.locator(".map-tiles > img").count()).toBeGreaterThan(0)
	})
})

test.describe("bugs", () => {
	test("Enter on a marker after a drag opens its popup", async ({ page }) => {
		await open(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.mouse.move(x + 60, y + 30, { steps: 5 })
		await page.mouse.up()
		await page.waitForTimeout(400)

		const [marker] = await visibleMarkers(page)

		await page.locator(`[id="${marker}"]`).focus()
		await page.keyboard.press("Enter")

		await expect(popup(page)).toBeVisible()
	})

	test("a tap that stops a wheel zoom keeps the new zoom", async ({ page }) => {
		await open(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.wheel(0, -400)
		await page.waitForTimeout(30)
		await page.mouse.down()
		await page.mouse.up()
		await page.waitForTimeout(600)

		expect((await modelView(page)).scale).toBeCloseTo(await liveScale(page), 3)
	})

	test("letting go after a pause doesn't fling the map", async ({ page }) => {
		await open(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.mouse.move(x + 150, y, { steps: 3 })
		await page.waitForTimeout(300)
		const held = await liveTransform(page)

		await page.mouse.up()
		await page.waitForTimeout(600)

		expect(await liveTransform(page)).toBe(held)
	})

	test("browser shortcuts pass through the focused map", async ({ page }) => {
		await open(page)

		const cancelled = await viewport(page).evaluate(node =>
			[
				{ key: "=", ctrlKey: true },
				{ key: "-", metaKey: true },
				{ key: "ArrowLeft", altKey: true },
			].map(init => {
				const event = new KeyboardEvent("keydown", { ...init, bubbles: true, cancelable: true })

				node.dispatchEvent(event)

				return event.defaultPrevented
			}),
		)

		expect(cancelled).toEqual([false, false, false])
	})

	test("two quick presses of + zoom in two levels", async ({ page }) => {
		await open(page)
		await viewport(page).focus()
		await page.keyboard.press("+")
		await page.keyboard.press("+")

		await expect.poll(async () => (await modelView(page)).scale).toBe(4)
	})

	test("tiles that fail to load are removed", async ({ page }) => {
		await page.route(/\/map-tiles\//, route => route.abort())
		await open(page, "/maps/astra-malorum")
		await viewport(page).focus()
		await page.keyboard.press("+")
		await page.waitForTimeout(1500)

		expect(await page.locator(".map-tiles > img").count()).toBe(0)
	})

	test("an unknown page has a title", async ({ page }) => {
		await page.goto("/nope")

		await expect(page).toHaveTitle(/Not found/)
	})
})

test.describe("re-review", () => {
	test("a fast drag keeps gliding after release", async ({ page }) => {
		await open(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.mouse.move(x + 250, y, { steps: 3 })
		await page.mouse.up()
		const released = await liveTransform(page)
		await page.waitForTimeout(400)

		expect(await liveTransform(page)).not.toBe(released)
	})

	test("clicking a marker near the edge opens it", async ({ page }) => {
		await open(page)

		const edge = await page.evaluate(() => {
			const box = document.querySelector(".map-viewport")!.getBoundingClientRect()

			return [...document.querySelectorAll("button.map-marker")].find(button => {
				const rect = button.getBoundingClientRect()
				const x = rect.left + rect.width / 2
				const y = rect.top + rect.height / 2

				return (
					y > box.bottom - 80 &&
					y < box.bottom - 20 &&
					x > box.left + 300 &&
					x < box.right - 300 &&
					document.elementFromPoint(x, y)?.closest("button") === button
				)
			})?.id
		})

		await page.locator(`[id="${edge}"]`).click({ delay: 80 })

		await expect(popup(page)).toBeVisible()
	})

	test("focused controls and the focused map show a ring", async ({ page }) => {
		await open(page)
		await page.keyboard.press("Tab")

		await expect(page.locator(":focus")).toHaveCSS("box-shadow", /4px/)

		await viewport(page).focus()
		await page.keyboard.press("Shift+Tab")
		await page.keyboard.press("Tab")

		expect(
			await viewport(page).evaluate(node => getComputedStyle(node, "::after").boxShadow),
		).toMatch(/inset/)
	})

	test("numbered marker names count from 1", async ({ page }) => {
		await open(page)

		const names = await page
			.locator("button.map-marker")
			.evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label") ?? ""))

		for (const name of names) {
			const match = /^(.*) \(\d+ of (\d+)\)$/.exec(name)

			if (match === null) continue

			for (let n = 1; n <= Number(match[2]); n++)
				expect(names).toContain(`${match[1]} (${n} of ${match[2]})`)
		}
	})

	test("a zoom button right after a wheel zoom steps from the new zoom", async ({ page }) => {
		await open(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.wheel(0, -600)
		await page.waitForTimeout(30)
		const wheeled = await liveScale(page)

		await page.getByRole("button", { name: "Zoom in" }).click()

		await expect.poll(async () => (await modelView(page)).scale).toBeGreaterThan(wheeled)
	})

	test("the popup fits a 320 px screen", async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 640 })
		await open(page)
		await viewport(page).focus()
		await page.keyboard.press("Tab")
		await page.keyboard.press("Enter")
		await expect(popup(page)).toBeVisible()

		const right = await popup(page).evaluate(node => node.getBoundingClientRect().right)

		expect(right).toBeLessThanOrEqual(320)
	})
})

test.describe("accessibility", () => {
	test("the map controls come before the markers in Tab order", async ({ page }) => {
		await open(page)
		await page.keyboard.press("Tab")

		await expect(page.locator(":focus")).toHaveAttribute("aria-label", "Zoom in")
	})

	test("the map is a labeled region that explains its keys", async ({ page }) => {
		await open(page)
		const map = page.getByRole("region", { name: /Terminus/ })

		await expect(map).toHaveAttribute("aria-roledescription", "map")
		await expect(map).toHaveAccessibleDescription(/arrow keys/i)
	})

	test("the page has one h1 and every marker a distinct name", async ({ page }) => {
		await open(page)

		await expect(page.locator("h1")).toHaveCount(1)

		const names = await page
			.locator("button.map-marker")
			.evaluateAll(buttons => buttons.map(button => button.getAttribute("aria-label")))

		expect(new Set(names).size).toBe(names.length)
	})

	test("focusing a marker off screen brings it into view", async ({ page }) => {
		await open(page)
		await viewport(page).focus()
		await page.keyboard.press("+")
		await page.keyboard.press("+")
		await expect.poll(async () => (await modelView(page)).scale).toBe(4)

		const hidden = await page.evaluate(() => {
			const box = document.querySelector(".map-viewport")!.getBoundingClientRect()

			return [...document.querySelectorAll("button.map-marker")].find(button => {
				const rect = button.getBoundingClientRect()

				return rect.right < box.left || rect.left > box.right
			})?.id
		})

		await page.locator(`[id="${hidden}"]`).focus()

		await expect
			.poll(() =>
				page.locator(`[id="${hidden}"]`).evaluate(button => {
					const box = document.querySelector(".map-viewport")!.getBoundingClientRect()
					const rect = button.getBoundingClientRect()

					return rect.left >= box.left && rect.right <= box.right
				}),
			)
			.toBe(true)
	})

	test("pan buttons move the map without dragging", async ({ page }) => {
		await open(page)
		const before = await modelView(page)

		await page.getByRole("button", { name: "Pan right" }).click()

		await expect.poll(async () => (await modelView(page)).x).toBeGreaterThan(before.x)
	})

	test("zoom out is disabled at the minimum zoom", async ({ page }) => {
		await open(page)
		const zoomOut = page.getByRole("button", { name: "Zoom out" })

		await zoomOut.click()
		await zoomOut.click()

		await expect(zoomOut).toHaveAttribute("aria-disabled", "true")
	})

	test("with reduced motion, zoom jumps without animating", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await open(page)
		await viewport(page).focus()
		await page.keyboard.press("+")

		expect(await liveScale(page)).toBe(2)
	})
})
