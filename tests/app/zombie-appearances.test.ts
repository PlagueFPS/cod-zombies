/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { afterEach, describe } from "vite-plus/test"
import { button, openApp } from "./open-app"

const HELLHOUND = "/bestiary/hellhound"

const HELLHOUND_GAME_COUNT = 7

const unfold = button(`Show all ${HELLHOUND_GAME_COUNT} games`)

const fold = button("Show fewer games")

const setHashWithoutEvent = (hash: string) =>
	window.history.replaceState(
		null,
		"",
		`${window.location.pathname}${window.location.search}${hash}`,
	)

const startUrl = window.location.href

afterEach(() => {
	window.history.replaceState(null, "", startUrl)
})

describe("zombie appearances", () => {
	it.effect("stay folded when the address doesn't ask for them", () =>
		Effect.gen(function* () {
			setHashWithoutEvent("")
			const { play } = yield* openApp(HELLHOUND)

			yield* play.expect(unfold).toExist()
			yield* play.expect(fold).toBeAbsent()
		}),
	)

	it.effect("unfold when the page opens at #appearances", () =>
		Effect.gen(function* () {
			setHashWithoutEvent("#appearances")
			const { play } = yield* openApp(HELLHOUND)

			yield* play.expect(fold).toExist()
			yield* play.expect(unfold).toBeAbsent()
		}),
	)

	it.effect("unfold when the hash changes to #appearances", () =>
		Effect.gen(function* () {
			setHashWithoutEvent("")
			const { play } = yield* openApp(HELLHOUND)
			yield* play.expect(unfold).toExist()

			setHashWithoutEvent("#overview")
			window.dispatchEvent(new HashChangeEvent("hashchange"))
			yield* play.expect(unfold).toExist()

			setHashWithoutEvent("#appearances")
			window.dispatchEvent(new HashChangeEvent("hashchange"))
			yield* play.expect(fold).toExist()
		}),
	)
})
