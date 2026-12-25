import { it } from "@effect/vitest"
import { Effect, Layer, Schema, Array as Arr, Option, String as Str } from "effect"
import { TestClock } from "effect/testing"
import { Component } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { BrowserCase, TestAnimationFrames, TestMediaQueries } from "effect/ui/html/testing"
import { Case } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { ScrollingDescription } from "@/components/cards/scrolling-description"
import { REDUCED_MOTION } from "@/utils/constants"

const LONG = Str.repeat(60)("The dead walk. ")

const Card = Html.component({
	name: "Card",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: $ => $.model,
	view: h => h.a.attrs({ href: "#card" }).children(ScrollingDescription(h, LONG)),
})

const MOUSE = "(hover: hover) and (pointer: fine)"

const must = (element: Element | null | undefined): HTMLElement => {
	if (!(element instanceof HTMLElement)) throw new Error("The card is missing an element")

	return element
}

const runDueCallbacks = Effect.callback<void>(resume => {
	requestAnimationFrame(() => resume(Effect.void))
}).pipe(Effect.repeat({ times: 2 }))

const openCard = Effect.fnUntraced(function* ({ height = 60 }: { readonly height?: number } = {}) {
	const frames = TestAnimationFrames.make()
	const media = TestMediaQueries.make()
	media.set(MOUSE, true)

	// Provided around the mount instead, the fakes would lose to the browser's own.
	const FakedCard = Card.pipe(
		Component.provide(
			Layer.mergeAll(
				Layer.succeed(HtmlSubscription.AnimationFrames, frames),
				Layer.succeed(HtmlSubscription.MediaQueries, media),
			),
		),
	)

	const container = document.createElement("div")
	document.body.append(container)
	yield* BrowserCase.mount(Case.make(FakedCard, { long: { props: {} } }).long, container)

	const link = must(container.querySelector("a"))
	const viewport = must(link.firstElementChild)
	const text = must(viewport.firstElementChild)

	link.style.cssText = "display: block; width: 300px"
	viewport.style.cssText = `height: ${height}px; overflow: hidden`
	text.style.display = "block"

	const y = () => new DOMMatrix(getComputedStyle(text).transform).m42

	return {
		link,
		viewport,
		media,
		enter: () => link.dispatchEvent(new MouseEvent("mouseenter")),
		leave: () => link.dispatchEvent(new MouseEvent("mouseleave")),
		wait: (ms: number) => Effect.andThen(TestClock.adjust(ms), runDueCallbacks),
		frame: frames.fire,
		y,
		isScrolling: () => {
			const before = y()
			frames.fire(100)

			return y() < before
		},
		isUnclamped: () => text.hasAttribute("data-scrolling"),
	}
})

const startUnfinishedLift = (element: HTMLElement) => {
	element.style.translate = "0 0"
	element.style.transition = "translate 60s"
	getComputedStyle(element).getPropertyValue("translate")
	element.style.translate = "0 -4px"

	return Option.getOrThrowWith(
		Arr.findFirst(element.getAnimations(), a => a instanceof CSSTransition),
		() => new Error("The lift did not start"),
	)
}

describe("ScrollingDescription", () => {
	it.effect("scrolls once the pointer has rested on the card", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			yield* card.wait(899)
			expect(card.isScrolling()).toBe(false)

			yield* card.wait(1)
			expect(card.isScrolling()).toBe(true)
			expect(card.isUnclamped()).toBe(true)
		}),
	)

	it.effect("stays still when the pointer leaves before the wait is over", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			yield* card.wait(500)
			card.leave()
			yield* card.wait(5000)
			expect(card.isScrolling()).toBe(false)
			expect(card.isUnclamped()).toBe(false)
		}),
	)

	it.effect("leaves text that fits alone, until the card gets narrower", () =>
		Effect.gen(function* () {
			const card = yield* openCard({ height: 2000 })

			card.enter()
			yield* card.wait(900)
			expect(card.isScrolling()).toBe(false)
			expect(card.isUnclamped()).toBe(false)

			yield* runDueCallbacks
			card.link.style.width = "40px"
			yield* runDueCallbacks
			expect(card.isScrolling()).toBe(true)
		}),
	)

	it.effect("starts over when the card changes width", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			yield* card.wait(900)
			card.frame(4000)
			expect(card.y()).toBeLessThan(-50)

			card.link.style.width = "200px"
			yield* runDueCallbacks
			expect(card.y()).toBeCloseTo(0, 0)
			expect(card.isScrolling()).toBe(true)
		}),
	)

	it.effect("eases back to the top before it clamps the text again", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			yield* card.wait(900)
			card.frame(2000)
			const left = card.y()
			card.leave()
			expect(card.y()).toBe(left)

			card.frame(100)
			expect(card.y()).toBeGreaterThan(left)
			expect(card.y()).toBeLessThan(0)
			expect(card.isUnclamped()).toBe(true)

			card.frame(140)
			expect(card.isUnclamped()).toBe(false)
			expect(card.y()).toBe(0)
		}),
	)

	it.effect("finishes easing back when the pointer returns, then scrolls again", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			yield* card.wait(900)
			card.frame(2000)
			card.leave()
			card.frame(100)
			card.enter()
			card.leave()
			card.enter()
			expect(card.isUnclamped()).toBe(true)

			card.frame(140)
			expect(card.isUnclamped()).toBe(false)

			yield* card.wait(900)
			expect(card.isScrolling()).toBe(true)
		}),
	)

	it.effect("stays still for a reader who prefers reduced motion", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.media.set(REDUCED_MOTION, true)
			card.enter()
			yield* card.wait(5000)
			expect(card.isScrolling()).toBe(false)
			expect(card.isUnclamped()).toBe(false)
		}),
	)

	it.effect("stays still when reduced motion is switched on during the wait", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			yield* card.wait(500)
			card.media.set(REDUCED_MOTION, true)
			yield* card.wait(400)
			expect(card.isScrolling()).toBe(false)
			expect(card.isUnclamped()).toBe(false)
		}),
	)

	it.effect("ignores the mouseenter of a tap, but not the keyboard, on a touch screen", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.media.set(MOUSE, false)
			card.enter()
			yield* card.wait(5000)
			expect(card.isScrolling()).toBe(false)

			card.link.focus({ focusVisible: true })
			yield* card.wait(900)
			expect(card.isScrolling()).toBe(true)
		}),
	)

	it.effect("waits for the card's lift to end", () =>
		Effect.gen(function* () {
			const card = yield* openCard()
			const lift = startUnfinishedLift(card.link)

			card.enter()
			yield* card.wait(900)
			yield* runDueCallbacks
			expect(card.isScrolling()).toBe(false)

			lift.finish()
			yield* runDueCallbacks
			expect(card.isScrolling()).toBe(true)
		}),
	)

	it.effect("stays still when the pointer leaves during the lift", () =>
		Effect.gen(function* () {
			const card = yield* openCard()
			const lift = startUnfinishedLift(card.link)

			card.enter()
			yield* card.wait(900)
			card.leave()
			lift.finish()
			yield* runDueCallbacks
			expect(card.isScrolling()).toBe(false)
		}),
	)

	it.effect("waits for the lift of the second visit, not the first", () =>
		Effect.gen(function* () {
			const card = yield* openCard()
			const first = startUnfinishedLift(card.link)

			card.enter()
			yield* card.wait(900)
			card.leave()

			const second = startUnfinishedLift(card.viewport)
			card.enter()
			yield* card.wait(900)
			first.finish()
			yield* runDueCallbacks
			expect(card.isScrolling()).toBe(false)

			second.finish()
			yield* runDueCallbacks
			expect(card.isScrolling()).toBe(true)
		}),
	)

	it.effect("stops when the card goes away", () =>
		Effect.gen(function* () {
			const card = yield* Effect.scoped(
				Effect.gen(function* () {
					const opened = yield* openCard()

					opened.enter()
					yield* opened.wait(900)
					expect(opened.isScrolling()).toBe(true)

					return opened
				}),
			)

			card.enter()
			yield* card.wait(5000)
			expect(card.isScrolling()).toBe(false)
		}),
	)

	it.effect("stays still when the lift ends after the card went away", () =>
		Effect.gen(function* () {
			const { card, lift } = yield* Effect.scoped(
				Effect.gen(function* () {
					const opened = yield* openCard()
					const started = startUnfinishedLift(opened.link)

					opened.enter()
					yield* opened.wait(900)

					return { card: opened, lift: started }
				}),
			)

			lift.finish()
			yield* runDueCallbacks
			expect(card.isScrolling()).toBe(false)
		}),
	)

	it.effect("keeps scrolling for the keyboard after the pointer leaves", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			yield* card.wait(900)
			card.link.focus({ focusVisible: true })
			card.leave()
			expect(card.isScrolling()).toBe(true)

			card.link.blur()
			expect(card.isScrolling()).toBe(false)
		}),
	)
})
