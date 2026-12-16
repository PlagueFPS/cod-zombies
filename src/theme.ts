import { BrowserKeyValueStore } from "@effect/platform-browser"
import { Effect, Layer } from "effect"
import { KeyValueStore } from "effect/persistence"
import { Command } from "effect/ui"
import { THEME_COLOR_OVERRIDE_ID, THEME_COLORS } from "@/utils/constants"

const applyTheme = (theme: "light" | "dark") => {
	const root = document.documentElement

	root.classList.add("theme-switching")
	root.classList.toggle("dark", theme === "dark")
	// Flush styles while transitions are off, then turn them back on.
	void window.getComputedStyle(root).color
	requestAnimationFrame(() => root.classList.remove("theme-switching"))

	const override = document.getElementById(THEME_COLOR_OVERRIDE_ID)
	const meta = override ?? document.createElement("meta")

	meta.id = THEME_COLOR_OVERRIDE_ID
	meta.setAttribute("name", "theme-color")
	meta.setAttribute("content", THEME_COLORS[theme])

	if (override === null) document.head.prepend(meta)
}

/**
 * Switches between light and dark, and remembers the choice. The `dark` class on `<html>` is the
 * only state: the script in `index.html` sets it before the first paint, and the classes read it.
 */
export class ToggleTheme extends Command.Service<ToggleTheme>()("theme/ToggleTheme", {}) {
	static readonly layerNoDeps = this.toLayer(
		Effect.gen(function* () {
			const store = yield* KeyValueStore.KeyValueStore

			return () =>
				Effect.gen(function* () {
					const theme = document.documentElement.classList.contains("dark") ? "light" : "dark"
					yield* store.set("theme", theme).pipe(Effect.ignore)

					if ("startViewTransition" in document)
						document.startViewTransition(() => applyTheme(theme))
					else applyTheme(theme)
				})
		}),
	)

	static readonly layer = this.layerNoDeps.pipe(
		Layer.provide(
			typeof window === "undefined"
				? KeyValueStore.layerMemory
				: BrowserKeyValueStore.layerLocalStorage,
		),
	)
}
