import { layer } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { TestClock } from "effect/testing"
import { Html } from "effect/ui/html"
import { HtmlPlay, TestMediaQueries } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { expect } from "vite-plus/test"
import { warmPageCode } from "@/routing/warm-page-code"

const testLayer = Layer.merge(TestHost.layer(), TestMediaQueries.layer)

layer(testLayer, { buildPerTest: true })("warmPageCode", it => {
	const openList = Effect.gen(function* () {
		const loaded: Array<string> = []

		const load = (name: string) => async () => {
			loaded.push(name)
		}

		const List = Html.component({
			name: "List",
			model: Schema.Null,
			message: Schema.Never,
		}).make({
			init: () => null,
			update: $ => $.model,
			subscriptions: () => [warmPageCode("Relics", [load("page"), load("guide")])],
			view: h => h.ul,
		})

		yield* HtmlPlay.make(List, {})

		return loaded
	})

	it.effect("loads an item's code shortly after the list, where links get no hover", () =>
		Effect.gen(function* () {
			yield* TestMediaQueries.set("(hover: none)", true)
			const loaded = yield* openList

			yield* TestClock.adjust("299 millis")
			expect(loaded).toEqual([])
			yield* TestClock.adjust("1 millis")
			expect(loaded).toEqual(["page", "guide"])
		}),
	)

	it.effect("leaves the code to the hover, where there is one", () =>
		Effect.gen(function* () {
			yield* TestMediaQueries.set("(hover: none)", false)
			const loaded = yield* openList

			yield* TestClock.adjust("1 hour")
			expect(loaded).toEqual([])
		}),
	)
})
