/** @vitest-environment happy-dom */

import { Array as Arr, Option, Result, Schema, String as Str } from "effect"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test"
import MapSettingsPanel from "@/components/map-settings-panel"
import { MapSettingsProvider, useMapSettings } from "@/contexts/interactive-map-settings"

const OPEN_PANEL = "Map Settings. Keyboard Shortcut: ?"

const decodeSettings = Schema.decodeResult(
	Schema.fromJsonString(
		Schema.Struct({
			markers: Schema.Struct({ iconSize: Schema.Finite, opacity: Schema.Finite }),
			popups: Schema.Struct({ disableAnimations: Schema.Boolean }),
		}),
	),
)

/** Stands in for the map: renders the icon size it would draw markers at. */
function MapIconSize() {
	const { settings } = useMapSettings()

	return <output id="map-icon-size">{settings.markers.iconSize}</output>
}

const mapIconSize = () => document.querySelector("#map-icon-size")?.textContent

let root: Root | undefined

beforeEach(async () => {
	const container = document.createElement("div")
	document.body.appendChild(container)
	root = createRoot(container)

	await act(async () =>
		root?.render(
			<MapSettingsProvider>
				<MapSettingsPanel />
				<MapIconSize />
			</MapSettingsProvider>,
		),
	)
})

afterEach(async () => {
	await act(async () => root?.unmount())
	root = undefined
	document.body.innerHTML = ""
	localStorage.clear()
})

describe("MapSettingsPanel", () => {
	test("saves every edited draft setting at once", async () => {
		await click(OPEN_PANEL)
		await pressSlider("ArrowRight")
		expect(document.body.textContent).toContain("36px")
		await toggle("disable-popup-animation")
		expect(localStorage.getItem("map-settings")).toBeNull()

		await click("Save")
		const saved = storedSettings()
		expect(saved.markers).toEqual({ iconSize: 36, opacity: 1 })
		expect(saved.popups).toEqual({ disableAnimations: true })
	})

	test("previews the draft on the map until it's saved or dropped", async () => {
		await click(OPEN_PANEL)
		await pressSlider("ArrowRight")
		expect(mapIconSize()).toBe("36")
		await click("Cancel")
		expect(mapIconSize()).toBe("32")

		await click(OPEN_PANEL)
		await pressSlider("ArrowRight")
		await click("Save")
		expect(mapIconSize()).toBe("36")
	})

	test("drops the draft on cancel", async () => {
		await click(OPEN_PANEL)
		await pressSlider("ArrowRight")
		await click("Cancel")
		await click(OPEN_PANEL)

		expect(document.body.textContent).toContain("32px")
		expect(localStorage.getItem("map-settings")).toBeNull()
	})

	test("offers a reset only for changed settings and resets just that one", async () => {
		await click(OPEN_PANEL)
		expect(resetButtons()).toHaveLength(0)
		await pressSlider("ArrowRight")
		expect(resetButtons()).toHaveLength(1)
		await act(async () => resetButtons()[0]?.click())
		expect(document.body.textContent).toContain("32px")
		expect(resetButtons()).toHaveLength(0)
	})
})

function storedSettings() {
	return Result.getOrThrow(decodeSettings(localStorage.getItem("map-settings") ?? "null"))
}

async function click(name: string) {
	const button = Option.getOrUndefined(
		Arr.findFirst(
			[...document.querySelectorAll<HTMLElement>('button, [role="tab"]')],
			entry => (entry.getAttribute("aria-label") ?? entry.textContent) === name,
		),
	)

	expect(button, `button ${name}`).toBeDefined()
	await act(async () => button?.click())
}

async function pressSlider(key: string) {
	const input = document.querySelector<HTMLInputElement>('input[type="range"]')
	expect(input).not.toBeNull()

	await act(async () => {
		input?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }))
	})
}

async function toggle(id: string) {
	const control = document.querySelector<HTMLElement>(`#${id}`)
	expect(control).not.toBeNull()
	await act(async () => control?.click())
}

function resetButtons() {
	return Arr.filter(
		[...document.querySelectorAll<HTMLElement>('[data-slot="tooltip-trigger"]')],
		button => Str.includes("text-foreground/60")(button.className),
	)
}
