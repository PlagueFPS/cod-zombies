/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator } from "effect/ui/html/testing"
import { Locator } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { button } from "../locators"
import { heading, openApp, toggle } from "./open-app"

/** The row a list in the sidebar is on. */
const currentIn = (list: "Maps" | "Layers") =>
	Locator.attr("aria-current").pipe(Locator.inside(HtmlLocator.role("navigation", { name: list })))

describe("map controls", () => {
	it.effect("hides and shows markers, all at once or by kind", () =>
		Effect.gen(function* () {
			const { play, address } = yield* openApp("/maps/totenreich")
			const doorBuy = toggle("Door Buy")

			yield* play.click(button("Hide All Markers"))
			yield* play.expect(doorBuy).toBeChecked(false)
			yield* play.click(button("Show All Markers"))
			yield* play.expect(doorBuy).toBeChecked()
			expect(address()).not.toContain("exclude")

			yield* play.click(doorBuy)
			expect(address()).toContain("exclude=door-buy")
			yield* play.expect(doorBuy).toBeChecked(false)
			yield* play.click(HtmlLocator.label("Door Buy"))
			yield* play.expect(doorBuy).toBeChecked()
		}),
	)

	it.effect("keeps every filter change when several come before the next render", () =>
		Effect.gen(function* () {
			const { play } = yield* openApp("/maps/totenreich")

			// A Play renders after each of its own clicks. These two are fired without waiting.
			Locator.fire(play.root.get(toggle("Door Buy")), "click")
			Locator.fire(play.root.get(toggle("Arsenal")), "click")

			yield* play.expect(toggle("Door Buy")).toBeChecked(false)
			yield* play.expect(toggle("Arsenal")).toBeChecked(false)

			yield* play.click(button("Hide All Markers"))
			yield* play.click(toggle("Door Buy"))
			yield* play.expect(toggle("Door Buy")).toBeChecked()
			yield* play.expect(toggle("Arsenal")).toBeChecked(false)
		}),
	)

	it.effect("switches layers", () =>
		Effect.gen(function* () {
			const { play, address } = yield* openApp("/maps/totenreich")
			yield* play.click(button("Boss Fight Arena"))
			yield* play.expect(currentIn("Layers")).toHaveText("Boss Fight Arena")
			expect(address()).toContain("layer=boss-fight-arena")
		}),
	)

	it.effect("links to every map from the list, which marks the one it's on", () =>
		Effect.gen(function* () {
			const { play } = yield* openApp("/maps/kowakujo")
			yield* play.expect(currentIn("Maps")).toHaveText("Kowakujō")
			yield* play
				.expect(HtmlLocator.role("link", { name: "Terminus" }))
				.toHaveAttribute("href", "/maps/terminus")
		}),
	)
})

describe("map settings", () => {
	const reset = (setting: string) => button(`Reset ${setting} to Default`)

	const openSettings = Effect.gen(function* () {
		const { play } = yield* openApp("/maps/totenreich")
		yield* play.click(button(/^Map Settings/))

		return play
	})

	it.effect("resets one slider and leaves the other", () =>
		Effect.gen(function* () {
			const play = yield* openSettings
			const iconSize = HtmlLocator.role("slider", { name: "Icon Size" })
			const opacity = HtmlLocator.role("slider", { name: "Opacity" })
			yield* play.keydown(iconSize, "ArrowLeft")
			yield* play.keydown(opacity, "ArrowLeft")
			yield* play.expect(iconSize).toHaveValue("28")
			yield* play.expect(opacity).toHaveValue("0.95")

			yield* play.click(reset("Icon Size"))
			yield* play.expect(iconSize).toHaveValue("32")
			yield* play.expect(opacity).toHaveValue("0.95")
			yield* play.expect(reset("Icon Size")).toBeAbsent()
			yield* play.click(reset("Opacity"))
			yield* play.expect(opacity).toHaveValue("1")
		}),
	)

	it.effect("resets one switch and leaves the others", () =>
		Effect.gen(function* () {
			const play = yield* openSettings
			const zoom = "Disable Zoom Animation"
			const others = ["Disable Flying Animation", "Disable Popup Animation"]

			for (const setting of [zoom, ...others]) yield* play.click(toggle(setting))

			yield* play.click(reset(zoom))
			yield* play.expect(toggle(zoom)).toBeChecked(false)
			yield* play.expect(reset(zoom)).toBeAbsent()

			for (const setting of others) {
				yield* play.expect(toggle(setting)).toBeChecked()
				yield* play.click(reset(setting))
				yield* play.expect(toggle(setting)).toBeChecked(false)
			}
		}),
	)
})

describe("map links", () => {
	it.effect("opens a layer by the id it had in older links", () =>
		Effect.gen(function* () {
			const { play } = yield* openApp("/maps/totenreich?layer=eidskallen")
			yield* play.expect(currentIn("Layers")).toHaveText("Main")
		}),
	)

	it.effect("reads filters from older links, which held each list as JSON", () =>
		Effect.gen(function* () {
			const exclude = encodeURIComponent('["door-buy","arsenal"]')
			const { play } = yield* openApp(`/maps/totenreich?exclude=${exclude}`)
			yield* play.expect(toggle("Door Buy")).toBeChecked(false)
			yield* play.expect(toggle("Arsenal")).toBeChecked(false)
			yield* play.expect(toggle("Exfil")).toBeChecked()
		}),
	)

	for (const path of ["/maps/nope", "/maps/terminus?layer=nope"])
		it.effect(`shows the not-found page for ${path}`, () =>
			Effect.gen(function* () {
				const { play } = yield* openApp(path)
				yield* play.expect(heading("Map could not be found")).toExist()
			}),
		)
})
