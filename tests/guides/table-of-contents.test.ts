import { it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlScene } from "effect/ui/html/testing"
import { describe } from "vite-plus/test"
import { ScrollToTop, ShowCurrent, TableOfContents } from "@/guides/table-of-contents"
import { button } from "../locators"

const headings = [{ id: "power", level: 2, text: "Turn On the Power" }] as const

const toggle = button(/^On this page/)

describe("TableOfContents", () => {
	// A Mac types the second letter while Alt is held.
	it.effect.each(["c", "ç"])("Alt+C collapses and expands the list (%s)", key =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(TableOfContents, { headings })
			scene.expect(toggle).toHaveAttribute("aria-expanded", "true")

			for (const expanded of ["false", "true"]) {
				scene.fireDocument("keydown", { key, alt: true })
				scene.expectExact(ShowCurrent.make({ where: "list" })).resolve(ShowCurrent, undefined)
				scene.expect(toggle).toHaveAttribute("aria-expanded", expanded)
			}
		}),
	)

	it.effect.each(["t", "†"])("Alt+T scrolls to the top (%s)", key =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(TableOfContents, { headings })
			scene.fireDocument("keydown", { key, alt: true }).expectExact(ScrollToTop)
			scene.resolve(ScrollToTop, undefined)
		}),
	)

	it.effect("leaves the letters alone without Alt", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(TableOfContents, { headings })
			scene.fireDocument("keydown", { key: "c" }).expectIgnored()
			scene.fireDocument("keydown", { key: "t" }).expectIgnored()
		}),
	)
})
