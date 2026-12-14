/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator } from "effect/ui/html/testing"
import { expect } from "vite-plus/test"
import { heading, openApp } from "./open-app"

const link = (name: string) => HtmlLocator.role("link", { name })

it.effect("shows the global not-found page for an unknown address", () =>
	Effect.gen(function* () {
		const { play } = yield* openApp("/definitely-not-a-real-route")
		yield* play.expect(heading("Page could not be found")).toExist()
		yield* play.expect(link("Back to Home")).toExist()
	}),
)

it.effect("names the missing guide and links to its listing", () =>
	Effect.gen(function* () {
		const { play, address } = yield* openApp("/bestiary/not-a-zombie")
		yield* play.expect(heading("Zombie could not be found")).toExist()
		expect(play.root.text()).toContain("Not A Zombie")
		yield* play.expect(link("View Bestiary")).toExist()
		expect(address()).toMatch(/\/bestiary\/not-a-zombie$/)
	}),
)

it.effect("shows why subscribing failed", () =>
	Effect.gen(function* () {
		const { play } = yield* openApp("/newsletter/subscribe/error?message=Test%20failure")
		yield* play.expect(heading("Subscribe Failed")).toExist()
		expect(play.root.text()).toContain("Test failure")
		yield* play.expect(link("Return to Homepage")).toExist()
	}),
)
