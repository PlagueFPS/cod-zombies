import { layer } from "@effect/vitest"
import { Effect } from "effect"
import { TestClock } from "effect/testing"
import { HtmlPlay } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { LastUpdated } from "@/components/last-updated"

layer(TestHost.layer(), { buildPerTest: true })("LastUpdated", it => {
	it.effect("keeps counting while the page stays open", () =>
		Effect.gen(function* () {
			const time = Locator.tag("time")
			// The test's clock starts at 0.
			const play = yield* HtmlPlay.make(LastUpdated, { lastModified: 0 })
			yield* play.expect(time).toHaveText("1 minute ago")

			yield* TestClock.adjust("5 minutes")
			yield* play.expect(time).toHaveText("5 minutes ago")
			yield* TestClock.adjust("2 hours")
			yield* play.expect(time).toHaveText("2 hours ago")
		}),
	)
})
