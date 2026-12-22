/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator } from "effect/ui/html/testing"
import { expect } from "vite-plus/test"
import { button } from "../locators"
import { openApp } from "./open-app"

it.effect("names each filter chip's remove button and removes only that filter", () =>
	Effect.gen(function* () {
		const { play, address } = yield* openApp("/main-quests?game=black-ops-7&game=black-ops-6")
		const removeBlackOps7 = button("Remove Black Ops 7")
		const removeBlackOps6 = button("Remove Black Ops 6")

		yield* play.expect(removeBlackOps6).toExist()
		yield* play.click(removeBlackOps7)
		yield* play.expect(removeBlackOps7).toBeAbsent()
		yield* play.expect(removeBlackOps6).toExist()
		expect(address()).not.toContain("black-ops-7")
		expect(address()).toContain("black-ops-6")

		yield* play.keydown(
			HtmlLocator.role("combobox", { name: "Filter: Game, Difficulty, Completion Time" }),
			"Backspace",
		)
		yield* play.expect(removeBlackOps6).toBeAbsent()
		expect(address()).not.toContain("black-ops-6")
	}),
)
