import { layer } from "@effect/vitest"
import { Effect } from "effect"
import { TestClock } from "effect/testing"
import { HtmlPlay } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { expect } from "vite-plus/test"
import { ShareButton } from "@/components/share-button"
import { useClipboard, useWorkingClipboard } from "../clipboard"
import { button, status } from "../locators"

const url = "https://example.com/relics"

layer(TestHost.layer(), { buildPerTest: true })("ShareButton", it => {
	it.effect("copies the address from the keyboard and says so for 3 seconds", () =>
		Effect.gen(function* () {
			const writeText = yield* useWorkingClipboard
			const play = yield* HtmlPlay.make(ShareButton, { url })
			yield* play.press("C", { ctrl: true, shift: true })
			expect(writeText.mock.calls).toEqual([[url]])
			yield* play.expect(status).toHaveText("URL copied")

			yield* TestClock.adjust("2 seconds")
			yield* play.expect(status).toHaveText("URL copied")
			yield* TestClock.adjust("1 second")
			yield* play.expect(status).toHaveText("")
		}),
	)

	it.effect("leaves Ctrl+C to the reader's own selection", () =>
		Effect.gen(function* () {
			const writeText = yield* useWorkingClipboard
			const play = yield* HtmlPlay.make(ShareButton, { url })
			yield* play.press("c", { ctrl: true })
			yield* play.expectIgnored()
			// With Caps Lock on.
			yield* play.press("C", { ctrl: true })
			yield* play.expectIgnored()
			expect(writeText).not.toHaveBeenCalled()
		}),
	)

	it.effect("says when the browser denies the copy", () =>
		Effect.gen(function* () {
			yield* useClipboard({ writeText: () => Promise.reject(new Error("denied")) })
			const play = yield* HtmlPlay.make(ShareButton, { url })
			yield* play.click(button(/^Copy URL/))
			yield* play.expect(status).toHaveText("Couldn't copy the URL")
		}),
	)
})
