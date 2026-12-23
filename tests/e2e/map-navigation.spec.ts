import { Array as Arr } from "effect"
import { expectInteractiveMapReady } from "./helpers/ui"
import { devices, expect, test, type Page } from "./test"

const markers = (page: Page) => page.locator('[data-slot="map-marker"][data-kind="marker"]')

const popup = (page: Page) => page.locator("#map-marker-popup")

/** The map's zoom and middle, once it has stopped moving. */
const mapView = async (page: Page) => {
	const viewport = page.locator('[data-slot="map-viewport"]')

	await expect(viewport).not.toHaveAttribute("data-moving")

	return viewport.evaluate(node => {
		const style = getComputedStyle(node)

		return {
			x: Number(style.getPropertyValue("--map-x")),
			y: Number(style.getPropertyValue("--map-y")),
			scale: Number(style.getPropertyValue("--map-scale")),
		}
	})
}

/** The scale in numbers, which the page writes once the map has settled. */
const scale = async (page: Page) => (await mapView(page)).scale

const expectReady = (page: Page) =>
	expect(page.locator('[data-slot="map-page"][data-ready]')).toBeVisible({ timeout: 15_000 })

const openMap = async (page: Page, path: string) => {
	await page.goto(path)
	await expectReady(page)
	await expect.poll(() => scale(page)).toBeGreaterThan(0)
}

test.describe("map links", () => {
	test("keeps filters and the layer through a reload, and leaves one history entry", async ({
		page,
	}) => {
		await page.goto("/maps")
		await page.locator('a[href="/maps/totenreich"]').first().click()
		await expectInteractiveMapReady(page)
		await page.getByRole("switch", { name: "Door Buy", exact: true }).click()
		await expect(page).toHaveURL(/exclude=door-buy/)
		await page.reload()
		await expect(page.getByRole("switch", { name: "Door Buy", exact: true })).not.toBeChecked()
		await page.goBack()
		await expect(page).toHaveURL(/\/maps$/)
		await page.goForward()
		await expect(page.getByRole("switch", { name: "Door Buy", exact: true })).not.toBeChecked()
	})
})

test.describe("map before its script runs", () => {
	test.use({ javaScriptEnabled: false })

	test("shows the whole map, fitted", async ({ page }) => {
		await page.goto("/maps/terminus")
		const viewport = await page.locator('[data-slot="map-viewport"]').boundingBox()
		const map = await page.locator('[data-slot="map-base"]').boundingBox()

		expect(map?.height).toBeCloseTo(viewport?.height ?? 0, 0)
		expect((map?.x ?? 0) - (viewport?.x ?? 0)).toBeGreaterThan(0)
	})
})

test.describe("map on a desktop", () => {
	test("opens a marker's popup and closes it again", async ({ page }) => {
		await openMap(page, "/maps/the-tomb")
		const marker = page.getByRole("button", { name: /^Exfil/ })
		await marker.click()
		await expect(popup(page).getByRole("heading", { name: /Exfil/ })).toBeVisible()
		await expect(popup(page)).toBeInViewport({ ratio: 1 })
		await page.keyboard.press("Escape")
		await expect(popup(page)).toBeHidden()
	})

	test("drags, scrolls and double-clicks", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		const start = await mapView(page)

		await page.mouse.move(800, 500)
		await page.mouse.wheel(0, -600)
		await expect.poll(() => scale(page)).toBeGreaterThan(start.scale * 1.5)
		const zoomed = await mapView(page)

		await page.mouse.down()
		await page.mouse.move(700, 450, { steps: 5 })
		await page.waitForTimeout(120)
		await page.mouse.up()
		await expect.poll(async () => (await mapView(page)).x).toBeGreaterThan(zoomed.x + 20)

		await page.getByRole("button", { name: "Reset Zoom" }).click()
		await expect.poll(() => scale(page)).toBeCloseTo(start.scale, 4)
		await page.mouse.dblclick(420, 690)
		await expect.poll(() => scale(page)).toBeGreaterThan(start.scale * 1.1)
	})

	test("glides to a wheel's zoom, or jumps there with the animation off", async ({ page }) => {
		await openMap(page, "/maps/terminus")

		/** The scales the map shows, frame by frame, after one turn of the wheel. */
		const turnWheel = async () => {
			const scales = await page.locator('[data-slot="map-stage"]').evaluateHandle(stage => {
				const seen = new Set<number>()

				const record = () => {
					seen.add(new DOMMatrix(getComputedStyle(stage).transform).a)
					requestAnimationFrame(record)
				}

				record()

				return { count: () => seen.size }
			})

			await page.mouse.move(800, 500)
			await page.mouse.wheel(0, -200)
			await page.waitForTimeout(600)

			return scales.evaluate(({ count }) => count())
		}

		// A jump shows two scales, before and after. A busy WebKit draws only a few between them.
		expect(await turnWheel()).toBeGreaterThan(2)

		await page.keyboard.press("?")
		await page.getByRole("switch", { name: "Disable Zoom Animation", exact: true }).click()
		await page.getByRole("button", { name: "Save" }).click()
		await expect(page.getByRole("dialog")).toBeHidden()
		expect(await turnWheel()).toBe(2)
	})

	test("loads sharper tiles as it zooms in", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		const zoomIn = page.getByRole("button", { name: "Zoom In" })

		await zoomIn.click()
		await zoomIn.click()
		await expect(zoomIn).toHaveAttribute("aria-disabled", "true")
		await expect(page.locator('[data-slot="map-tiles"] img[src*="/1/"]').first()).toBeVisible()
	})

	test("finds a marker from the keyboard alone", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		await page.keyboard.press("/")
		const search = page.getByRole("combobox", { name: "Search areas and markers" })
		await expect(search).toBeFocused()
		await page.keyboard.type("exfil")
		await expect(page.getByRole("option").first()).toBeVisible()
		await page.keyboard.press("Enter")
		await expect(popup(page)).toBeVisible()
		await expect(popup(page)).toBeInViewport({ ratio: 1 })
		await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
		await page.keyboard.press("Escape")
		await expect(popup(page)).toBeHidden()
	})

	for (const { key, lands } of [
		{ key: "Tab", lands: "the control after the map" },
		{ key: "Shift+Tab", lands: "the map" },
	] as const) {
		test(`${key} leaves a marker's popup for ${lands}, and closes it`, async ({ page }) => {
			await openMap(page, "/maps/the-tomb")
			await page.getByRole("button", { name: /^Exfil/ }).click()
			await expect(popup(page).getByRole("button", { name: "Close" })).toBeFocused()
			await page.keyboard.press(key)
			await expect(popup(page)).toBeHidden()

			await expect(
				key === "Tab"
					? page.locator('[data-slot="map-viewport"] ~ * :focus')
					: page.locator('[data-slot="map-viewport"]:focus'),
			).toHaveCount(1)
		})
	}

	test("a press on another marker moves the open popup to it", async ({ page }) => {
		await openMap(page, "/maps/the-tomb")
		await page.getByRole("button", { name: /^Exfil/ }).click()
		await expect(popup(page)).toBeVisible()
		const first = await popup(page).getByRole("heading").textContent()

		// The popup and the map's edge can cover a marker, so the press goes to one that is clear.
		const other = await mapView(page).then(() =>
			markers(page).evaluateAll(all => {
				const clear = all.find(marker => {
					const { x, y, width, height } = marker.getBoundingClientRect()
					const top = document.elementFromPoint(x + width / 2, y + height / 2)

					return marker.getAttribute("aria-expanded") !== "true" && marker.contains(top)
				})

				return clear?.id ?? ""
			}),
		)

		await page.locator(`[id="${other}"]`).click()
		await expect(popup(page).getByRole("heading")).not.toHaveText(first ?? "")
		await expect(popup(page)).toBeVisible()
	})

	test("pans and zooms with the keys", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		const start = await mapView(page)
		await page.getByRole("region", { name: /Interactive Map/ }).focus()
		await page.keyboard.press("+")
		await expect.poll(() => scale(page)).toBeGreaterThan(start.scale)
		const zoomed = await mapView(page)
		await page.keyboard.press("ArrowRight")
		await expect.poll(async () => (await mapView(page)).x).toBeGreaterThan(zoomed.x)
		await page.keyboard.press("0")
		await expect.poll(() => scale(page)).toBeCloseTo(start.scale, 4)
	})

	test("remembers a closed sidebar", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		await page.getByRole("button", { name: "Close Sidebar" }).click()
		await expect(page.getByRole("button", { name: "Hide All Markers" })).not.toBeInViewport()
		await page.reload()
		await expect(page.getByRole("button", { name: "Open Sidebar" })).toBeVisible()
		await expect(page.getByRole("button", { name: "Hide All Markers" })).not.toBeInViewport()
		await expectReady(page)
		await page.keyboard.press("Control+b")
		await expect(page.getByRole("button", { name: "Hide All Markers" })).toBeInViewport()
	})

	test("previews marker settings, and keeps only what is saved", async ({ page }) => {
		// As an earlier visit saved it, without the settings added since.
		await page.addInitScript(() => {
			if (localStorage.getItem("map-settings") === null)
				localStorage.setItem(
					"map-settings",
					'{"_version":1,"markers":{"iconSize":48,"opacity":1},"popups":{"disableAnimations":true},"general":{"disableZoomAnimation":false,"disableFlyToAnimation":true}}',
				)
		})
		await openMap(page, "/maps/the-tomb")

		const size = () =>
			markers(page)
				.first()
				.locator("img")
				.evaluate((img: HTMLElement) => img.offsetWidth)

		await expect.poll(size).toBe(48)

		await page.keyboard.press("?")
		const dialog = page.getByRole("dialog", { name: "Interactive Map Settings" })
		await expect(
			dialog.getByRole("switch", { name: "Disable Popup Animation", exact: true }),
		).toBeChecked()
		await dialog.getByRole("slider", { name: "Icon Size" }).press("ArrowRight")
		await expect.poll(size).toBe(52)
		await dialog.getByRole("button", { name: "Cancel" }).click()
		await expect.poll(size).toBe(48)

		await page.keyboard.press("?")
		await dialog.getByRole("slider", { name: "Icon Size" }).press("ArrowLeft")
		await dialog.getByRole("button", { name: "Save" }).click()
		await page.reload()
		await expect.poll(size).toBe(44)
	})

	test("groups markers that overlap when asked to", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		const all = await markers(page).count()
		await page.keyboard.press("?")
		await page.getByRole("switch", { name: "Group Nearby Markers" }).click()
		await page.getByRole("button", { name: "Save" }).click()
		const groups = page.locator('[data-slot="map-marker"][data-kind="group"]')
		await expect(groups.first()).toBeVisible()
		expect(await markers(page).count()).toBeLessThan(all)
		const before = await scale(page)
		await groups.first().click({ force: true })
		await expect.poll(() => scale(page)).toBeGreaterThan(before)
	})
})

test.describe(() => {
	// On a sharper screen the first zoom already needs sharper tiles, so there would be none to fade.
	test.use({ deviceScaleFactor: 1 })

	test("fades a sharper tile in the first time only", async ({ page }) => {
		await openMap(page, "/maps/totenreich")
		const tiles = page.locator('[data-slot="map-tiles"] > img')

		// The least opacity any tile was drawn at since it was last asked.
		const seen = await page.locator('[data-slot="map-tiles"]').evaluateHandle(node => {
			const seen = { least: 1 }

			const look = () => {
				for (const tile of node.querySelectorAll("img"))
					seen.least = Math.min(seen.least, Number(getComputedStyle(tile).opacity))
				requestAnimationFrame(look)
			}

			look()

			return seen
		})

		const zoomIn = async () => {
			await seen.evaluate(seen => (seen.least = 1))
			await page.getByRole("button", { name: "Zoom In" }).click()
			await page.getByRole("button", { name: "Zoom In" }).click()
			await expect(tiles.first()).toBeVisible()
			await expect(tiles.first()).toHaveCSS("opacity", "1")

			return seen.evaluate(({ least }) => least)
		}

		expect(await zoomIn()).toBeLessThan(0.9)
		await page.getByRole("button", { name: "Reset Zoom" }).click()
		await expect(tiles).toHaveCount(0)
		expect(await zoomIn()).toBe(1)
	})
})

test("lines its buttons up with the map controls", async ({ page }) => {
	await openMap(page, "/maps/terminus")
	await page.getByRole("button", { name: "Close Sidebar" }).click()

	const topOf = async (name: string) =>
		(await page.getByRole("button", { name }).boundingBox())?.y ?? Number.NaN

	for (const [left, right] of [
		["Open Sidebar", "Zoom In"],
		["Search the map", "Zoom Out"],
	] as const)
		await expect
			.poll(async () => Math.abs((await topOf(left)) - (await topOf(right))))
			.toBeLessThanOrEqual(1)
})

test("keeps the map it's on in view, in a list three maps tall", async ({ page }) => {
	await openMap(page, "/maps/the-tomb")
	const list = page.getByRole("navigation", { name: "Maps" })
	const box = await list.boundingBox()
	const row = await list.locator("[aria-current=page]").boundingBox()

	expect(await list.getByRole("link").count()).toBeGreaterThan(3)
	expect(box?.height).toBe((row?.height ?? 0) * 3)
	expect(row?.y).toBeGreaterThanOrEqual(box?.y ?? Infinity)
	expect((row?.y ?? Infinity) + (row?.height ?? 0)).toBeLessThanOrEqual(
		(box?.y ?? 0) + (box?.height ?? 0),
	)
})

test.describe("map on a phone", () => {
	const { defaultBrowserType: _, ...phone } = devices["Pixel 7"]

	test.use({
		...phone,
		// Safari runs on Apple screens, whose pixel ratios are whole. At the Pixel's 2.625, WebKit
		// rounds the header's 1px border down to whole device pixels, and the map stops 0.25px short.
		deviceScaleFactor: async ({ browserName }, use) =>
			use(browserName === "webkit" ? 3 : phone.deviceScaleFactor),
	})

	test("fills the screen whatever an ad adds to the page", async ({ page }) => {
		await openMap(page, "/maps/rex-infernus")

		// As Google's ads do: the bottom banner pads the page, and others are placed inside it.
		await page.evaluate(() => {
			document.body.style.padding = "0 0 300px"
			const ad = document.createElement("div")
			ad.style.cssText = "flex:none;height:400px"
			document.body.append(ad)
		})

		const map = await page.locator('[data-slot="map-viewport"]').boundingBox()
		const header = await page.locator("header").boundingBox()

		expect(map?.y).toBe(header?.height)
		expect((map?.y ?? 0) + (map?.height ?? 0)).toBe(page.viewportSize()?.height)
	})

	test("shows the settings a tab at a time, at one height", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		await page.getByRole("button", { name: /^Map Settings/ }).tap()
		const dialog = page.getByRole("dialog", { name: "Interactive Map Settings" })
		await expect(dialog.getByRole("slider", { name: "Icon Size" })).toBeVisible()

		// Its layout height, as the box grows while the dialog opens.
		const height = () =>
			dialog.evaluate(node => (node instanceof HTMLElement ? node.offsetHeight : 0))

		const atFirst = await height()
		expect(atFirst).toBeLessThan((page.viewportSize()?.height ?? 0) * 0.65)

		await dialog.getByRole("tab", { name: "Animations" }).tap()
		await dialog.getByRole("switch", { name: "Disable Zoom Animation", exact: true }).tap()
		expect(await height()).toBe(atFirst)
		await dialog.getByRole("tab", { name: "Controls" }).tap()
		await expect(
			dialog.getByRole("switch", { name: "Show Pan Buttons", exact: true }),
		).toBeVisible()
		expect(await height()).toBe(atFirst)
	})

	test("opens the sidebar over the map, and searches with it closed", async ({ page }) => {
		await openMap(page, "/maps/terminus")
		await expect(page.getByRole("button", { name: "Hide All Markers" })).toHaveCount(0)
		await page.getByRole("button", { name: "Open Sidebar" }).tap()
		await page.getByRole("button", { name: "Hide All Markers" }).tap()
		await expect(page).toHaveURL(/exclude=/)
		await page.getByRole("button", { name: "Show All Markers" }).tap()
		await page.getByRole("button", { name: "Close Sidebar" }).tap()
		await expect(page.getByRole("button", { name: "Hide All Markers" })).toHaveCount(0)
		await page.getByRole("button", { name: "Search the map" }).tap()
		await expect(page.getByRole("combobox", { name: "Search areas and markers" })).toBeFocused()
		await page.keyboard.type("temple island")
		await page.getByRole("option", { name: "Temple Island", exact: true }).tap()
		await expect.poll(() => scale(page)).toBeGreaterThan(0.8)
	})

	test("keeps the map sharp and the markers in place while fingers pan and zoom it", async ({
		page,
		browserName,
	}) => {
		test.skip(browserName !== "chromium", "Multi-touch needs the Chrome DevTools Protocol")
		await openMap(page, "/maps/rex-infernus")
		const touch = await page.context().newCDPSession(page)

		const send = (type: "touchStart" | "touchMove" | "touchEnd", ...xs: ReadonlyArray<number>) =>
			touch.send("Input.dispatchTouchEvent", {
				type,
				touchPoints: Arr.map(xs, (x, id) => ({ x, y: 450, id })),
			})

		// Notes on every frame how far the markers shift against the map, and how far the picture
		// is stretched, which is how much detail Safari loses on it.
		const seen = await page.locator('[data-slot="map-viewport"]').evaluateHandle(viewport => {
			const whileMoving = { shaken: 0, stretched: 0, tiles: 0, frames: 0 }
			const spots = new Map<Element, { readonly x: number; readonly y: number }>()
			const stage = viewport.querySelector<HTMLElement>('[data-slot="map-stage"]')
			const tiles = () => viewport.querySelectorAll('[data-slot="map-tiles"] > img').length

			const look = () => {
				requestAnimationFrame(look)

				if (stage === null || !viewport.hasAttribute("data-moving")) return
				const map = stage.getBoundingClientRect()
				whileMoving.frames++
				whileMoving.tiles = Math.max(whileMoving.tiles, tiles())
				whileMoving.stretched = Math.max(whileMoving.stretched, map.width / stage.offsetWidth)

				for (const pin of viewport.querySelectorAll('[data-kind="marker"]')) {
					const box = pin.getBoundingClientRect()
					const x = (box.left + box.width / 2 - map.left) / map.width
					const y = (box.top + box.height / 2 - map.top) / map.height
					const last = spots.get(pin)
					spots.set(pin, { x, y })

					if (last === undefined) continue

					whileMoving.shaken = Math.max(
						whileMoving.shaken,
						Math.abs(x - last.x) * map.width,
						Math.abs(y - last.y) * map.height,
					)
				}
			}

			look()

			return whileMoving
		})

		const look = () => seen.evaluate(whileMoving => ({ ...whileMoving }))

		await send("touchStart", 155, 255)

		for (let step = 1; step <= 40; step++) await send("touchMove", 155 - step * 3, 255 + step * 3)

		const zoom = await look()
		expect(zoom.frames).toBeGreaterThan(5)
		expect(zoom.shaken).toBeLessThan(0.05)
		// The tiles it passes would be dropped again, so they wait for the zoom to rest.
		expect(zoom.tiles).toBe(0)
		await send("touchEnd")

		await expect(page.locator('[data-slot="map-viewport"]')).not.toHaveAttribute("data-moving")
		await page.waitForLoadState("networkidle")
		await seen.evaluate(whileMoving => Object.assign(whileMoving, { shaken: 0, stretched: 0 }))
		await send("touchStart", 300)

		for (let step = 1; step <= 15; step++) await send("touchMove", 300 - step * 8)
		const pan = await look()
		await send("touchEnd")
		expect(pan.tiles).toBeGreaterThan(0)
		expect(pan.stretched).toBeCloseTo(1, 2)
		expect(pan.shaken).toBeLessThan(0.05)
	})

	test("zooms by pinch and double tap, pans by drag, and opens a marker by tap", async ({
		page,
		browserName,
	}) => {
		test.skip(browserName !== "chromium", "Multi-touch needs the Chrome DevTools Protocol")
		await openMap(page, "/maps/the-tomb")
		const start = await scale(page)
		const touch = await page.context().newCDPSession(page)

		const send = (
			type: "touchStart" | "touchMove" | "touchEnd",
			...points: ReadonlyArray<readonly [number, number]>
		) =>
			touch.send("Input.dispatchTouchEvent", {
				type,
				touchPoints: Arr.map(points, ([x, y], id) => ({ x, y, id })),
			})

		await send("touchStart", [180, 450], [230, 450])

		for (let step = 1; step <= 6; step++)
			await send("touchMove", [180 - step * 15, 450], [230 + step * 15, 450])
		await send("touchEnd")
		await expect.poll(() => scale(page)).toBeGreaterThan(start * 2)

		const pinched = await mapView(page)
		await send("touchStart", [300, 500])

		for (let step = 1; step <= 6; step++) await send("touchMove", [300 - step * 20, 500])
		await page.waitForTimeout(120)
		await send("touchEnd")
		await expect.poll(async () => (await mapView(page)).x).toBeGreaterThan(pinched.x + 10)

		await page.getByRole("button", { name: "Reset Zoom" }).tap()
		await expect.poll(() => scale(page)).toBeCloseTo(start, 4)
		await page.touchscreen.tap(200, 250)
		await page.touchscreen.tap(200, 250)
		await expect.poll(() => scale(page)).toBeGreaterThan(start * 1.1)

		await page.getByRole("button", { name: "Reset Zoom" }).tap()
		await expect.poll(() => scale(page)).toBeCloseTo(start, 4)
		await page
			.getByRole("button", { name: /^Arsenal/ })
			.first()
			.tap()
		await expect(popup(page)).toBeInViewport({ ratio: 1 })
	})
})
