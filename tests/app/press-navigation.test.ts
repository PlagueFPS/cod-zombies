/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect, Record as Rec } from "effect"
import { Locator } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { openApp } from "./open-app"

const marked = Locator.attr("data-press-nav")

/** Counts the clicks a press of the mouse, before its release, makes on a link. */
const clicksOf = (link: HTMLElement, press: MouseEventInit = {}) => {
	let clicks = 0

	link.addEventListener("click", event => {
		clicks++
		event.preventDefault()
	})
	link.dispatchEvent(
		new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, ...press }),
	)

	return clicks
}

/** A link as the page would have it, beside the app's own. */
const addLink = (attributes: Readonly<Record<string, string>>) => {
	const link = document.createElement("a")

	for (const [name, value] of Rec.toEntries(attributes)) link.setAttribute(name, value)
	document.body.append(link)

	return link
}

describe("pressing the mouse on a link", () => {
	it.effect("follows a marked link at once", () =>
		Effect.gen(function* () {
			yield* openApp("/nothing-here")

			expect(clicksOf(addLink({ href: "/relics", "data-press-nav": "" }))).toBe(1)
		}),
	)

	it.effect("leaves any other link to the browser", () =>
		Effect.gen(function* () {
			yield* openApp("/nothing-here")

			expect(clicksOf(addLink({ href: "/relics" }))).toBe(0)
			expect(clicksOf(addLink({ href: "https://example.com/relics", "data-press-nav": "" }))).toBe(
				0,
			)
			expect(clicksOf(addLink({ href: "/relics", "data-press-nav": "", target: "_blank" }))).toBe(0)
		}),
	)

	it.effect("leaves a press that opens a new tab or a menu to the browser", () =>
		Effect.gen(function* () {
			yield* openApp("/nothing-here")
			const link = { href: "/relics", "data-press-nav": "" }

			expect(clicksOf(addLink(link), { ctrlKey: true })).toBe(0)
			expect(clicksOf(addLink(link), { button: 2 })).toBe(0)
		}),
	)

	it.effect("marks the site's own ways around, and no link in a guide's text", () =>
		Effect.gen(function* () {
			const { play, visit } = yield* openApp("/nothing-here")

			yield* visit("/main-quests/black-ops-6/terminus")
			const guide = Locator.attr("id", "body")

			yield* play.expect(guide).toExist()
			yield* play.expect(marked.pipe(Locator.inside(guide))).toBeAbsent()
			yield* play.expect(marked.pipe(Locator.inside(Locator.tag("header")))).toExist()
		}),
	)
})
