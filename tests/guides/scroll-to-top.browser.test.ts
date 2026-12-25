import { it } from "@effect/vitest"
import { Effect, Fiber } from "effect"
import { TestAnimationFrames } from "effect/ui/html/testing"
import { expect } from "vite-plus/test"
import { ScrollToTop } from "@/guides/table-of-contents"

it.effect("ScrollToTop eases the page to its top, then ends", () =>
	Effect.gen(function* () {
		const page = document.createElement("div")
		page.style.height = "5000px"
		document.body.append(page)
		window.scrollTo(0, 1000)

		const scroll = yield* Effect.forkChild(ScrollToTop.make().effect, { startImmediately: true })

		yield* TestAnimationFrames.fire(100)
		expect(window.scrollY).toBeCloseTo(500, 0)

		yield* TestAnimationFrames.fire(100)
		expect(window.scrollY).toBe(0)
		yield* Fiber.join(scroll)

		window.scrollTo(0, 300)
		yield* TestAnimationFrames.fire(100)
		expect(window.scrollY).toBe(300)
	}).pipe(Effect.provide(TestAnimationFrames.layer)),
)
