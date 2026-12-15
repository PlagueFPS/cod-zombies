/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator } from "effect/ui/html/testing"
import { describe, expect } from "vite-plus/test"
// The dialog and its results load with the first open, which the test host doesn't wait for.
import { AfterPaint } from "@/components/search-popup"
import "@/utils/search-items"
import { button, openApp, option } from "./open-app"

const dialog = HtmlLocator.role("dialog")

describe("site search", () => {
	const box = HtmlLocator.role("combobox", { name: "Search" })

	it.effect("opens a result whose whole title was typed", () =>
		Effect.gen(function* () {
			const { play, address } = yield* openApp("/")
			yield* play.press("k", { ctrl: true })
			// The results follow the empty dialog's first frame, which the test host doesn't draw.
			yield* play.mounted(AfterPaint, undefined)
			yield* play.type(box, "The Frozen Dawn")
			yield* play.expect(option("The Frozen Dawn")).toExist()
			yield* play.keydown(box, "Enter")

			expect(address()).toMatch(/\/main-quests\/wwii\/the-frozen-dawn$/)
			yield* play.expect(dialog).toBeAbsent()
		}),
	)
})

describe("map search", () => {
	const box = HtmlLocator.role("combobox", { name: "Search areas and markers" })

	it.effect("finds a map's markers while its area names are hidden", () =>
		Effect.gen(function* () {
			const { play } = yield* openApp("/maps/terminus?exclude=label")
			yield* play.click(button("Search the map"))
			yield* play.type(box, "Juggernog")
			expect(play.root.all(option(/Juggernog/)).length).toBeGreaterThan(0)
		}),
	)
})
