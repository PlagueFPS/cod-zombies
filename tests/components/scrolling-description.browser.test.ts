import { it } from "@effect/vitest"
import { Array as Arr, Effect, Schema } from "effect"
import { Html } from "effect/ui/html"
import { BrowserCase } from "effect/ui/html/testing"
import { Case } from "effect/ui/testing"
import { describe, expect, vi } from "vite-plus/test"
import { ScrollingDescription } from "@/components/cards/scrolling-description"

const LONG = "The dead walk. ".repeat(60)

const Card = Html.component({
	name: "Card",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: $ => $.model,
	view: h => h.a.attrs({ href: "#card" }).children(ScrollingDescription(h, LONG)),
})

const Cases = Case.make(Card, { long: { props: {} } })

const must = (element: Element | null | undefined): HTMLElement => {
	if (!(element instanceof HTMLElement)) throw new Error("The card is missing an element")

	return element
}

const runDueCallbacks = Effect.promise(async () => {
	for (let frame = 0; frame < 3; frame++)
		await new Promise(resolve => requestAnimationFrame(resolve))
})

const openCard = Effect.fnUntraced(function* ({ height = 60 }: { readonly height?: number } = {}) {
	const container = document.createElement("div")
	document.body.append(container)
	yield* BrowserCase.mount(Cases.long, container)

	const link = must(container.querySelector("a"))
	const viewport = must(link.firstElementChild)
	const text = must(viewport.firstElementChild)

	link.style.cssText = "display: block; width: 300px"
	viewport.style.cssText = `height: ${height}px; overflow: hidden`
	text.style.display = "block"

	vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })

	const loops = () =>
		Arr.filter(text.getAnimations(), a => a.effect?.getTiming().iterations === Infinity)

	return {
		link,
		viewport,
		enter: () => link.dispatchEvent(new MouseEvent("mouseenter")),
		leave: () => link.dispatchEvent(new MouseEvent("mouseleave")),
		wait: (ms: number) => vi.advanceTimersByTime(ms),
		scrollTo: (ms: number) => {
			for (const loop of loops()) loop.currentTime = ms
		},
		finishReturn: () => {
			for (const animation of text.getAnimations()) animation.finish()
		},
		loops,
		isScrolling: () => loops().length > 0,
		isUnclamped: () => text.hasAttribute("data-scrolling"),
	}
})

const startUnfinishedLift = (element: HTMLElement) => {
	element.style.translate = "0 0"
	element.style.transition = "translate 60s"
	void getComputedStyle(element).translate
	element.style.translate = "0 -4px"

	const lift = element.getAnimations().find(a => a instanceof CSSTransition)

	if (lift === undefined) throw new Error("The lift did not start")

	return lift
}

describe("ScrollingDescription", () => {
	it.effect("scrolls once the pointer has rested on the card", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			card.wait(899)
			expect(card.isScrolling()).toBe(false)

			card.wait(1)
			expect(card.isScrolling()).toBe(true)
			expect(card.isUnclamped()).toBe(true)
		}),
	)

	it.effect("stays still when the pointer leaves before the wait is over", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			card.wait(500)
			card.leave()
			card.wait(5000)
			expect(card.isScrolling()).toBe(false)
			expect(card.isUnclamped()).toBe(false)
		}),
	)

	it.effect("leaves text that fits alone, until the card gets narrower", () =>
		Effect.gen(function* () {
			const card = yield* openCard({ height: 2000 })

			card.enter()
			card.wait(900)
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
			card.wait(900)
			yield* runDueCallbacks
			const [before] = card.loops()

			card.link.style.width = "200px"
			yield* runDueCallbacks
			expect(before?.playState).toBe("idle")
			expect(card.loops()).toHaveLength(1)
		}),
	)

	it.effect("eases back to the top before it clamps the text again", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			card.wait(900)
			card.scrollTo(2000)
			card.leave()
			expect(card.isScrolling()).toBe(false)
			expect(card.isUnclamped()).toBe(true)

			card.finishReturn()
			yield* runDueCallbacks
			expect(card.isUnclamped()).toBe(false)
		}),
	)

	it.effect("scrolls again when the pointer comes back during the ease to the top", () =>
		Effect.gen(function* () {
			const card = yield* openCard()

			card.enter()
			card.wait(900)
			card.scrollTo(2000)
			card.leave()
			card.enter()
			card.wait(900)
			yield* runDueCallbacks
			expect(card.loops()).toHaveLength(1)
			expect(card.isUnclamped()).toBe(true)
		}),
	)

	it.effect("waits for the card's lift to end", () =>
		Effect.gen(function* () {
			const card = yield* openCard()
			const lift = startUnfinishedLift(card.link)

			card.enter()
			card.wait(900)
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
			card.wait(900)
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
			card.wait(900)
			card.leave()

			const second = startUnfinishedLift(card.viewport)
			card.enter()
			card.wait(900)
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
					opened.wait(900)
					expect(opened.isScrolling()).toBe(true)

					return opened
				}),
			)

			card.enter()
			card.wait(5000)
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
					opened.wait(900)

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
			card.wait(900)
			card.link.focus({ focusVisible: true })
			card.leave()
			expect(card.isScrolling()).toBe(true)

			card.link.blur()
			expect(card.isScrolling()).toBe(false)
		}),
	)
})
