/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator } from "effect/ui/html/testing"
import { describe, expect } from "vite-plus/test"
import { button } from "../locators"
import { openApp } from "./open-app"

describe("turning the pages of a listing with the arrow keys", () => {
	it.effect("goes both ways, stops at the first page, and can be undone with Back", () =>
		Effect.gen(function* () {
			const { play, address, back } = yield* openApp("/side-quests?page=2&game=black-ops-6")
			yield* play.press("ArrowRight")
			expect(address()).toMatch(/page=3/)
			expect(address()).toMatch(/game=black-ops-6/)

			yield* play.press("ArrowLeft")
			yield* play.press("ArrowLeft")
			expect(address()).not.toMatch(/page=/)
			expect(address()).toMatch(/game=black-ops-6/)
			yield* play.expect(button("Previous")).toBeDisabled()

			yield* play.press("ArrowLeft")
			yield* play.expectIgnored()
			yield* play
				.expect(HtmlLocator.role("link", { name: "Page 1" }))
				.toHaveAttribute("aria-current", "page")

			yield* back
			expect(address()).toMatch(/page=2/)
		}),
	)

	it.effect("leaves the arrows to the filter box", () =>
		Effect.gen(function* () {
			const { play, address } = yield* openApp("/side-quests?page=2")
			yield* play.focus(HtmlLocator.role("combobox", { name: /^Filter/ }))
			yield* play.press("ArrowRight")
			yield* play.expectIgnored()
			expect(address()).toMatch(/page=2$/)
		}),
	)
})
