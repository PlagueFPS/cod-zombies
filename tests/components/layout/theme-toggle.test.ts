/** @vitest-environment happy-dom */

import { layer } from "@effect/vitest"
import { Effect, Exit, Layer } from "effect"
import { KeyValueStore } from "effect/persistence"
import { Component } from "effect/ui"
import { HtmlLocator, HtmlPlay, TestGlobalEvents } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { afterEach, expect } from "vite-plus/test"
import { ThemeToggle, ThemeToggleNoDeps } from "@/components/layout/theme-toggle"
import { ToggleTheme } from "@/theme"

const toggle = HtmlLocator.role("button", { name: /^Toggle Theme/ })

const themeColor = () => document.head.querySelectorAll('meta[name="theme-color"]')

const isDark = () => document.documentElement.classList.contains("dark")

const resetTheme = () => {
	document.documentElement.classList.remove("dark", "theme-switching")

	for (const meta of themeColor()) meta.remove()
	localStorage.removeItem("theme")
}

afterEach(resetTheme)

layer(TestGlobalEvents.layer.pipe(Layer.provideMerge(TestHost.layer())), { buildPerTest: true })(
	"ThemeToggle",
	it => {
		it.effect("switches to dark and back, remembering each choice", () =>
			Effect.gen(function* () {
				resetTheme()
				const play = yield* HtmlPlay.make(ThemeToggle, { hotkey: false })

				yield* play.click(toggle)
				expect(isDark()).toBe(true)
				expect(localStorage.getItem("theme")).toBe("dark")
				expect(Array.from(themeColor(), meta => meta.getAttribute("content"))).toEqual(["#0a0a0a"])
				expect(document.getElementById("theme-color-override")).toBe(themeColor()[0])

				yield* play.click(toggle)
				expect(isDark()).toBe(false)
				expect(localStorage.getItem("theme")).toBe("light")
				expect(Array.from(themeColor(), meta => meta.getAttribute("content"))).toEqual(["#ffffff"])
			}),
		)

		it.effect("starts from the theme already on the page", () =>
			Effect.gen(function* () {
				resetTheme()
				document.documentElement.classList.add("dark")
				const play = yield* HtmlPlay.make(ThemeToggle, { hotkey: false })

				yield* play.click(toggle)
				expect(isDark()).toBe(false)
				expect(localStorage.getItem("theme")).toBe("light")
				expect(themeColor()[0]?.getAttribute("content")).toBe("#ffffff")
			}),
		)

		it.effect("toggles with T only when it owns the hotkey", () =>
			Effect.gen(function* () {
				resetTheme()
				const play = yield* HtmlPlay.make(ThemeToggle, { hotkey: true })

				yield* play.press("t")
				expect(isDark()).toBe(true)
				expect(localStorage.getItem("theme")).toBe("dark")
			}),
		)

		it.effect("ignores T on the copy without the hotkey", () =>
			Effect.gen(function* () {
				resetTheme()
				const play = yield* HtmlPlay.make(ThemeToggle, { hotkey: false })

				// The Play refuses a key nothing listens for, which is the point: this copy doesn't listen.
				const pressed = yield* Effect.exit(play.press("t"))
				expect(Exit.isFailure(pressed)).toBe(true)
				expect(isDark()).toBe(false)
				expect(localStorage.getItem("theme")).toBeNull()
			}),
		)
	},
)

const refusingStore = KeyValueStore.makeStringOnly({
	get: () => Effect.undefined,
	set: () => Effect.fail(new KeyValueStore.KeyValueStoreError({ method: "set", message: "full" })),
	remove: () => Effect.void,
	clear: Effect.void,
	size: Effect.succeed(0),
	keys: Effect.succeed([]),
})

const ThemeToggleRefusingStore = ThemeToggleNoDeps.pipe(
	Component.provide(
		ToggleTheme.layerNoDeps.pipe(
			Layer.provide(Layer.succeed(KeyValueStore.KeyValueStore, refusingStore)),
		),
	),
)

layer(
	ToggleTheme.layerNoDeps.pipe(
		Layer.provideMerge(KeyValueStore.layerMemory),
		Layer.provideMerge(TestHost.layer()),
	),
	{ buildPerTest: true },
)("ToggleTheme with another store", it => {
	it.effect("remembers the choice in the store it is given", () =>
		Effect.gen(function* () {
			resetTheme()
			const store = yield* KeyValueStore.KeyValueStore
			const play = yield* HtmlPlay.make(ThemeToggleNoDeps, { hotkey: false })

			yield* play.click(toggle)
			const remembered = yield* store.get("theme")
			expect(isDark()).toBe(true)
			expect(remembered).toBe("dark")
			expect(localStorage.getItem("theme")).toBeNull()
		}),
	)

	it.effect("still switches the theme when the store refuses the write", () =>
		Effect.gen(function* () {
			resetTheme()
			const play = yield* HtmlPlay.make(ThemeToggleRefusingStore, { hotkey: false })

			yield* play.click(toggle)
			expect(isDark()).toBe(true)
			expect(themeColor()[0]?.getAttribute("content")).toBe("#0a0a0a")
		}),
	)
})
