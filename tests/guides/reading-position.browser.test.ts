import { layer } from "@effect/vitest"
import { Effect, Layer } from "effect"
import { HtmlPlay, TestAnimationFrames, TestGlobalEvents } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { TableOfContents } from "@/guides/table-of-contents"

const testLayer = Layer.mergeAll(
	TestHost.layer(),
	TestAnimationFrames.layer,
	TestGlobalEvents.layer,
)

layer(testLayer, { buildPerTest: true })("the reading position", it => {
	it.effect("follows the page once a frame, however often it scrolls", () =>
		Effect.gen(function* () {
			const guide = document.createElement("div")
			guide.id = "body"
			guide.style.height = `${window.innerHeight + 1000}px`
			document.body.append(guide)
			window.scrollTo(0, 0)

			const play = yield* HtmlPlay.make(TableOfContents, { headings: [] })
			const shown = Locator.text("0%")
			yield* play.expect(shown).toExist()

			window.scrollTo(0, 200)
			yield* TestGlobalEvents.fire("window", "scroll")
			window.scrollTo(0, 500)
			yield* TestGlobalEvents.fire("window", "scroll")
			yield* play.expect(shown).toExist()

			yield* TestAnimationFrames.fire()
			yield* play.expect(Locator.text("50%")).toExist()

			window.scrollTo(0, 1000)
			yield* TestGlobalEvents.fire("window", "resize")
			yield* TestAnimationFrames.fire()
			yield* play.expect(Locator.text("100%")).toExist()
		}),
	)
})
