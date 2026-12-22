/** @vitest-environment happy-dom */

import { it } from "@effect/vitest"
import { Effect } from "effect"
import { afterAll, beforeAll, describe, expect } from "vite-plus/test"
import { hydrateApp } from "./open-app"

// happy-dom has no `document.fonts`, which the share button waits for. Without it the button fails to
// mount, and that reads as a page that didn't hydrate.
beforeAll(() => {
	Object.defineProperty(document, "fonts", {
		configurable: true,
		value: { ready: Promise.resolve() },
	})
})

afterAll(() => {
	Reflect.deleteProperty(document, "fonts")
})

describe("keeps what the server drew", () => {
	it.effect.each([
		["home", "/", "Unlock the Secrets ofCall of Duty:Zombies"],
		["main quests", "/main-quests", "Main Quests"],
		["main quest", "/main-quests/black-ops-6/terminus", "Terminus"],
		["side quests, on a later page", "/side-quests?page=2", "Side Quests"],
		[
			"side quest",
			"/side-quests/black-ops-7/totenreich/hidden-power-ups-totenreich",
			"Hidden Power-Ups",
		],
		["relics", "/relics", "Cursed Relics"],
		["relic", "/relics/black-ops-7/lawyers-pen", "Lawyer's Pen"],
		["bestiary", "/bestiary", "Bestiary"],
		["zombie", "/bestiary/hellhound", "Hellhound"],
		["maps", "/maps", "Interactive Maps"],
		["map", "/maps/terminus", "Terminus Interactive Map"],
		["privacy policy", "/privacy-policy", "Privacy Policy"],
		["unsubscribe", "/newsletter/unsubscribe", "Unsubscribe from Newsletter"],
		["not found", "/nothing-here", "Page could not be found"],
	] as const)("%s", ([, url, title]) =>
		Effect.gen(function* () {
			const { container } = yield* hydrateApp(url)
			// Guards against an address that quietly became the not-found page.
			expect(container.querySelector("h1")?.textContent).toBe(title)
		}),
	)
})
