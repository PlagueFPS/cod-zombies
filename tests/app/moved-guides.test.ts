/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { expect } from "vite-plus/test"
import { heading, openApp } from "./open-app"

for (const [link, canonical, title] of [
	["/main-quests/foo/terminus", "/main-quests/black-ops-6/terminus", "Terminus"],
	[
		"/side-quests/x/y/free-500-points",
		"/side-quests/black-ops-3/shadows-of-evil/free-500-points",
		"Free 500 Points",
	],
	["/relics/foo/lawyers-pen", "/relics/black-ops-7/lawyers-pen", "Lawyer's Pen"],
] as const)
	it.effect(`a link to ${link} ends up at the guide's own address`, () =>
		Effect.gen(function* () {
			const { play, visit, back, address } = yield* openApp("/nothing-here")

			yield* visit(link)
			yield* play.expect(heading(title)).toExist()
			expect(address()).toBe(canonical)

			// The wrong address leaves no trace, so Back doesn't run into it again.
			yield* back
			expect(address()).toBe("/nothing-here")
		}),
	)

it.effect("a link to a heading of a moved guide keeps the heading, and drops unknown params", () =>
	Effect.gen(function* () {
		const { play, visit, address, hash } = yield* openApp("/nothing-here")

		yield* visit("/main-quests/foo/terminus?ref=share#introduction")
		yield* play.expect(heading("Terminus")).toExist()
		expect(address()).toBe("/main-quests/black-ops-6/terminus")
		expect(hash()).toBe("#introduction")
	}),
)

it.effect("a link to a guide that doesn't exist keeps its address", () =>
	Effect.gen(function* () {
		const { play, visit, address } = yield* openApp("/nothing-here")

		yield* visit("/main-quests/foo/not-a-map")
		yield* play.expect(heading("Main Quest could not be found")).toExist()
		expect(address()).toBe("/main-quests/foo/not-a-map")
	}),
)
