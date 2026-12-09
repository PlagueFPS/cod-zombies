import { expect, test, type Page } from "@playwright/test"

/** Opens a map as it starts, with all of it in view. */
const openWhole = async (page: Page, path = "/maps/terminus") => {
	await page.goto(path)
	// DriveMap writes the stage transform once it mounts, so this marks hydration.
	await page.locator(".map-stage[style*='transform']").waitFor()
}

const viewport = (page: Page) => page.locator(".map-viewport")

/**
 * Opens a map zoomed in to full size, one image pixel per screen pixel, where markers sit far
 * enough apart to click. Terminus can zoom no further.
 */
const open = async (page: Page, path = "/maps/terminus") => {
	await openWhole(page, path)
	await viewport(page).focus()

	while ((await liveScale(page)) < 1) {
		const before = await liveScale(page)

		await page.keyboard.press("+")
		await expect.poll(() => modelView(page).then(view => view.scale)).toBeGreaterThan(before)
	}
}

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

		return [
			...document.querySelectorAll<HTMLButtonElement>(
				"button.map-marker:not(.map-cluster, .map-label)",
			),
		].flatMap(button => {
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
		})
	}, below)

/** Picks the first search result for `query`, the way a keyboard user reaches a marker. */
const search = async (page: Page, query: string) => {
	await page.keyboard.press("/")
	await expect(page.getByRole("combobox", { name: "Search areas and markers" })).toBeFocused()
	await page.keyboard.type(query)
	await expect(page.getByRole("option").first()).toBeVisible()
	await page.keyboard.press("Enter")
}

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
		await open(page, "/maps/astra-malorum")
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

	// Which paths are pages is a unit test. This checks the Worker sends the codes.
	test("the server answers 200 for a map and 404 for an unknown one", async ({ request }) => {
		expect((await request.get("/maps/terminus")).status()).toBe(200)
		expect((await request.get("/maps/nope")).status()).toBe(404)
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
		await open(page, "/maps/astra-malorum")
		await page.keyboard.press("-")
		await expect.poll(async () => (await modelView(page)).scale).toBe(0.5)
		await page.keyboard.press("+")
		await page.keyboard.press("+")

		await expect.poll(async () => (await modelView(page)).scale).toBe(2)
	})

	test("tiles that fail to load are removed", async ({ page }) => {
		await page.route(/\/map-tiles\//, route => route.abort())
		await open(page, "/maps/astra-malorum")
		await viewport(page).focus()
		await page.keyboard.press("+")
		await page.waitForTimeout(1500)

		expect(await page.locator(".map-tiles > img").count()).toBe(0)
	})
})

/** Saves settings before the page loads, as a reader who changed them earlier would have. */
const withSettings = (page: Page, json: string) =>
	page.addInitScript(saved => localStorage.setItem("map-settings", saved), json)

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

			return [...document.querySelectorAll("button.map-marker:not(.map-cluster, .map-label)")].find(
				button => {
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
				},
			)?.id
		})

		await page.locator(`[id="${edge}"]`).click({ delay: 80 })

		await expect(popup(page)).toBeVisible()
	})

	test("focused controls and the focused map show a ring", async ({ page }) => {
		await open(page)
		// The controls come right before the map.
		await page.keyboard.press("Shift+Tab")

		await expect(page.locator(":focus")).toHaveCSS("box-shadow", /4px/)

		await page.keyboard.press("Tab")

		expect(
			await viewport(page).evaluate(node => getComputedStyle(node, "::after").boxShadow),
		).toMatch(/inset/)
	})

	test("a zoom button right after a wheel zoom steps from the new zoom", async ({ page }) => {
		await openWhole(page)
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
		await search(page, "ammo")
		await expect(popup(page)).toBeVisible()

		const right = await popup(page).evaluate(node => node.getBoundingClientRect().right)

		expect(right).toBeLessThanOrEqual(320)
	})

	test("letting go over a control doesn't leave the map dragging", async ({ page }) => {
		await open(page)
		const button = (await page.getByRole("button", { name: "Zoom in" }).boundingBox())!
		const y = button.y + button.height / 2

		await page.mouse.move(button.x - 2, y)
		await page.mouse.down()
		await page.mouse.move(button.x + 1, y)
		await page.mouse.up()
		const before = await liveTransform(page)

		await page.mouse.move(button.x - 300, y + 300, { steps: 5 })

		expect(await liveTransform(page)).toBe(before)
	})

	test("a marker clicked while the map moves to another ends up centered", async ({ page }) => {
		await open(page)
		const [first, second] = await visibleMarkers(page, true)

		const centerOf = (id: string | undefined) =>
			page.locator(`[id="${id}"]`).evaluate(node => {
				const rect = node.getBoundingClientRect()

				return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
			})

		// The second click lands 50 ms into the pan toward the first marker.
		await page.evaluate(
			async ([a, b]) => {
				document.getElementById(a ?? "")?.click()
				await new Promise(resolve => setTimeout(resolve, 50))
				document.getElementById(b ?? "")?.click()
			},
			[first, second],
		)

		await page.waitForTimeout(600)
		const box = (await viewport(page).boundingBox())!
		const settled = await centerOf(second)

		expect(Math.abs(settled.x - (box.x + box.width / 2))).toBeLessThan(2)
		expect(Math.abs(settled.y - (box.y + box.height / 2))).toBeLessThan(2)
	})

	for (const key of ["Tab", "Shift+Tab"])
		test(`${key} out of the popup closes it and returns to its marker`, async ({ page }) => {
			await open(page)
			await search(page, "ammo")
			await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
			const marker = await page.locator("[aria-expanded='true'].map-marker").getAttribute("id")
			await page.keyboard.press(key)

			await expect(popup(page)).toBeHidden()
			await expect(page.locator(`[id="${marker}"]`)).toBeFocused()
		})

	test("switching the popup to another marker moves focus into it", async ({ page }) => {
		await open(page)
		const [first, second] = await visibleMarkers(page, true)

		await page.locator(`[id="${first}"]`).click()
		await expect(popup(page)).toBeVisible()
		await page.locator(`[id="${second}"]`).click()

		await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
	})

	test("a marker focused under the controls is moved clear of them", async ({ page }) => {
		await withSettings(page, '{"panButtons":true}')
		await open(page)
		const markers = await visibleMarkers(page)
		const target = page.locator(`[id="${markers.at(-1)}"]`)
		const button = (await page.getByRole("button", { name: "Pan left" }).boundingBox())!
		const marker = (await target.boundingBox())!
		const { x, y } = await emptyPoint(page)

		// Drag the marker under the button, then hold still so the release doesn't fling.
		await page.mouse.move(x, y)
		await page.mouse.down()

		await page.mouse.move(
			x + button.x + button.width / 2 - (marker.x + marker.width / 2),
			// Near the button's top, which a fixed margin from the edge would count as clear.
			y + button.y + 8 - (marker.y + marker.height / 2),
			{ steps: 10 },
		)

		await page.waitForTimeout(300)
		await page.mouse.up()
		await page.waitForTimeout(300)

		await target.focus()

		await expect
			.poll(() =>
				target.evaluate(node => {
					const rect = node.getBoundingClientRect()

					return (
						document
							.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
							?.closest("button") === node
					)
				}),
			)
			.toBe(true)
	})

	test("a flick after holding still still glides", async ({ page }) => {
		await open(page)
		const { x, y } = await emptyPoint(page)

		await page.mouse.move(x, y)
		await page.mouse.down()
		await page.waitForTimeout(2000)
		await page.mouse.move(x + 250, y, { steps: 3 })
		await page.mouse.up()
		const released = await liveTransform(page)
		await page.waitForTimeout(400)

		expect(await liveTransform(page)).not.toBe(released)
	})
})

test.describe("accessibility", () => {
	test("the map controls come before the markers in Tab order", async ({ page }) => {
		await openWhole(page)

		// The sidebar comes first. The first stop on the map after it is a control.
		for (let presses = 0; presses < 200; presses++) {
			await page.keyboard.press("Tab")

			const onMap = await page.evaluate(
				() => document.activeElement?.closest(".map-controls, .map-markers") !== null,
			)

			if (onMap) break
		}

		await expect(page.locator(":focus")).toHaveAttribute("aria-label", "Zoom in")
	})

	test("the map is one Tab stop, without its markers", async ({ page }) => {
		await openWhole(page)
		await viewport(page).focus()
		await page.keyboard.press("Tab")

		expect(await page.evaluate(() => document.activeElement?.closest(".map-viewport"))).toBeNull()
	})

	test("slash opens the sidebar and its search, and a pick closes it again", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 })
		await openWhole(page)
		await expect(page.locator("#map-sidebar")).toBeHidden()

		await search(page, "ammo")

		await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
		await expect(page.locator("#map-sidebar")).toBeHidden()
	})

	test("a marker result opens its popup with the map at least at its area's zoom", async ({
		page,
	}) => {
		await openWhole(page)
		const before = await modelView(page)

		await search(page, "ammo cache in security overlook")

		await expect(popup(page)).toContainText("Ammo Cache")
		await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
		await expect.poll(async () => (await modelView(page)).scale).toBeGreaterThan(before.scale)
	})

	test("an area result zooms in to the area and opens nothing", async ({ page }) => {
		await openWhole(page)
		const before = await modelView(page)

		await search(page, "holding cells")

		await expect.poll(async () => (await modelView(page)).scale).toBeGreaterThan(before.scale)
		await expect(popup(page)).toBeHidden()
	})

	test("the pan buttons start hidden and can be turned on", async ({ page }) => {
		await openWhole(page)
		await expect(page.getByRole("button", { name: "Pan left" })).toHaveCount(0)

		await page.getByRole("button", { name: "Map settings" }).click()
		await page.getByRole("switch", { name: "Show pan buttons" }).click()
		await page.keyboard.press("Escape")

		await expect(page.getByRole("button", { name: "Pan left" })).toBeVisible()
	})

	test("focusing a marker off screen brings it into view", async ({ page }) => {
		await open(page, "/maps/astra-malorum")
		await page.keyboard.press("+")
		await expect.poll(async () => (await modelView(page)).scale).toBe(2)

		const hidden = await page.evaluate(() => {
			const box = document.querySelector(".map-viewport")!.getBoundingClientRect()

			return [...document.querySelectorAll("button.map-marker:not(.map-cluster, .map-label)")].find(
				button => {
					const rect = button.getBoundingClientRect()

					return rect.right < box.left || rect.left > box.right
				},
			)?.id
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
		await withSettings(page, '{"panButtons":true}')
		await open(page)
		const before = await modelView(page)

		await page.getByRole("button", { name: "Pan right" }).click()

		await expect.poll(async () => (await modelView(page)).x).toBeGreaterThan(before.x)
	})

	test("with reduced motion, zoom jumps without animating", async ({ page }) => {
		await page.emulateMedia({ reducedMotion: "reduce" })
		await open(page, "/maps/astra-malorum")
		await page.keyboard.press("+")

		expect(await liveScale(page)).toBe(2)
	})
})

test.describe("features", () => {
	test("the map starts with all of it in view, before and after scripts run", async ({ page }) => {
		const fits = () =>
			page.evaluate(() => {
				const box = document.querySelector(".map-viewport")!.getBoundingClientRect()
				const map = document.querySelector(".map-stage")!.getBoundingClientRect()

				return (
					map.left >= box.left - 1 &&
					map.right <= box.right + 1 &&
					map.top >= box.top - 1 &&
					map.bottom <= box.bottom + 1 &&
					(Math.abs(map.width - box.width) < 1 || Math.abs(map.height - box.height) < 1)
				)
			})

		await page.route("**/*.js", route => route.abort())
		await page.goto("/maps/terminus")
		expect(await fits()).toBe(true)

		await page.unroute("**/*.js")
		await openWhole(page)
		expect(await fits()).toBe(true)
		await expect(page.getByRole("button", { name: "Zoom out" })).toHaveAttribute(
			"aria-disabled",
			"true",
		)
	})

	test("zoom stops where the sharpest tiles show one pixel per screen pixel", async ({ page }) => {
		// Terminus has only its 2048 image, and Astra Malorum a 4096 one as well.
		for (const [path, scale] of [
			["/maps/terminus", 1],
			["/maps/astra-malorum", 2],
		] as const) {
			await open(page, path)

			while (
				(await page.getByRole("button", { name: "Zoom in" }).getAttribute("aria-disabled")) !==
				"true"
			)
				await page.keyboard.press("+")

			await expect.poll(async () => (await modelView(page)).scale).toBeCloseTo(scale, 3)
			await page.keyboard.press("+")
			await page.waitForTimeout(300)
			expect(await liveScale(page)).toBeCloseTo(scale, 3)
		}
	})

	test("a wheel past the zoom limit leaves the map at rest", async ({ page }) => {
		await open(page)
		await expect(page.getByRole("button", { name: "Zoom in" })).toHaveAttribute(
			"aria-disabled",
			"true",
		)
		const { x, y } = await emptyPoint(page)
		const before = await liveTransform(page)
		// Counts each time the map starts moving, which redraws its layers when it stops.
		await viewport(page).evaluate(node => {
			node.dataset.moves = "0"
			new MutationObserver(() => {
				if (node.hasAttribute("data-moving"))
					node.dataset.moves = String(Number(node.dataset.moves) + 1)
			}).observe(node, { attributeFilter: ["data-moving"] })
		})

		await page.mouse.move(x, y)
		await page.mouse.wheel(0, -400)
		await page.waitForTimeout(300)

		await expect(viewport(page)).toHaveAttribute("data-moves", "0")
		expect(await liveTransform(page)).toBe(before)
	})

	test("Enter on a cluster zooms in to its markers and focuses the first one", async ({ page }) => {
		await withSettings(page, '{"groupMarkers":true}')
		await openWhole(page)
		const cluster = page.locator(".map-cluster").first()
		const first = await cluster.getAttribute("data-map-focus")
		const before = await modelView(page)

		await cluster.focus()
		await page.keyboard.press("Enter")

		await expect.poll(async () => (await modelView(page)).scale).toBeGreaterThan(before.scale)
		// The first marker, or the smaller cluster that still holds it.
		await expect(page.locator(`[id="${first}"], [id="cluster-${first}"]`)).toBeFocused()
	})

	test("settings apply at once and survive a reload", async ({ page }) => {
		const errors: Array<string> = []

		page.on("pageerror", error => errors.push(error.message))
		await openWhole(page)
		await expect(page.locator(".map-cluster")).toHaveCount(0)

		await page.getByRole("button", { name: "Map settings" }).click()
		await page.getByRole("switch", { name: "Group nearby markers" }).click()
		await page.keyboard.press("Escape")
		await expect(page.locator(".map-cluster").first()).toBeVisible()

		// The server renders the defaults, and the browser applies the saved settings.
		await openWhole(page)
		await expect(page.locator(".map-cluster").first()).toBeVisible()
		expect(errors).toEqual([])
	})

	test("with grouping on, opening a second marker leaves its button in place", async ({ page }) => {
		await withSettings(page, '{"groupMarkers":true}')
		await open(page, "/maps/astra-malorum")
		const [first] = await visibleMarkers(page, true)

		await page.locator(`[id="${first}"]`).click()
		await expect(popup(page)).toBeVisible()
		// A marker the open popup doesn't cover.
		const second = (await visibleMarkers(page)).find(id => id !== first) ?? ""

		// Moving a pressed button takes the focus off it, which can close the popup it opens.
		await page.evaluate(id => {
			const button = document.getElementById(id)

			new MutationObserver(records => {
				if (records.some(record => [...record.removedNodes].includes(button!)))
					document.body.dataset.markerMoved = ""
			}).observe(document.querySelector(".map-markers")!, { childList: true })
		}, second)
		await page.locator(`[id="${second}"]`).click()
		await page.waitForTimeout(800)

		await expect(page.locator(`[id="${second}"]`)).toHaveAttribute("aria-expanded", "true")
		await expect(popup(page)).toBeVisible()
		await expect(page.locator("body")).not.toHaveAttribute("data-marker-moved")
	})

	test("an area's name zooms in to the area", async ({ page }) => {
		await openWhole(page)
		const before = await modelView(page)

		// With the whole map in view, markers crowd the name, so this presses it from the keyboard.
		await page.getByRole("button", { name: "Holding Cells" }).focus()
		await page.keyboard.press("Enter")

		await expect.poll(async () => (await modelView(page)).scale).toBeGreaterThan(before.scale)
	})

	test("on a narrow screen the sidebar starts closed and opens over the map", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 })
		await open(page)
		const toggle = page.getByRole("button", { name: "Sidebar" })

		await expect(page.locator("#map-sidebar")).toBeHidden()
		await expect(toggle).toHaveAttribute("aria-expanded", "false")

		await toggle.click()
		await expect(page.locator("#map-sidebar")).toBeVisible()
		await expect(toggle).toHaveAttribute("aria-expanded", "true")
	})

	test("a filter writes the address bar, and switching layers keeps it", async ({ page }) => {
		await open(page, "/maps/astra-malorum")
		await page.getByRole("switch", { name: /^Perk/ }).click()
		await expect(page).toHaveURL(/\/maps\/astra-malorum\?exclude=perk$/)

		await page.getByRole("link", { name: "Mars" }).click()
		// Mars has no perks, so the filter only rides along in the URL until the reader comes back.
		await expect(page).toHaveURL(/\/maps\/astra-malorum\/mars\?exclude=perk$/)
		await page.getByRole("link", { name: "Main Map" }).click()
		await expect(page.getByRole("switch", { name: /^Perk/ })).toHaveAttribute(
			"aria-checked",
			"false",
		)
	})
})
