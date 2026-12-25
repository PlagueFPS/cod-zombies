import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Schema, String as Str } from "effect"
import { describe, expect } from "vite-plus/test"
import { atRest, ScrollEvent, step } from "@/components/cards/scroll-state"

const Happening = Schema.Literals([
	"enter",
	"leave",
	"focus",
	"blur",
	"delay ends",
	"oldest lift ends",
	"newest lift ends",
	"resize",
	"resize, and the text fits",
])

type Happening = typeof Happening.Type

const happeningsArb = Arbitrary.array(Arbitrary.schema(Happening), { maxLength: 60 })

const makeSimulatedCard = () => {
	let state = atRest
	let hovered = false
	let focused = false
	let delaying = false
	let watching = false
	let scrolling = false
	let visit = 0
	let lifts: ReadonlyArray<{ readonly lift: number; readonly visit: number }> = []

	const send = (event: ScrollEvent) => {
		const [next, command] = step(state, event)
		state = next

		if (command === "Delay") delaying = true

		if (command === "AwaitLift") lifts = Arr.append(lifts, { lift: state.latestLift, visit })

		if (command === "RestartScroll") {
			scrolling = true
			watching = true
			delaying = false
		}

		if (command === "Stop") {
			scrolling = false
			watching = false
			delaying = false
		}
	}

	const point = (on: boolean) => {
		if (on && !hovered && !focused) visit++
		hovered = on
		send(ScrollEvent.Hovered({ on }))
	}

	const focus = (on: boolean) => {
		if (on && !hovered && !focused) visit++
		focused = on
		send(ScrollEvent.Focused({ on }))
	}

	const endLift = (index: number) => {
		const ended = lifts[index]

		if (ended === undefined) return
		const wasScrolling = scrolling
		lifts = Arr.filter(lifts, other => other !== ended)
		send(ScrollEvent.LiftEnded({ lift: ended.lift }))

		if (!wasScrolling && scrolling)
			expect(ended.visit, "the lift that started the scroll").toBe(visit)
	}

	const happen = (happening: Happening) => {
		if (happening === "enter") point(true)

		if (happening === "leave") point(false)

		if (happening === "focus") focus(true)

		if (happening === "blur") focus(false)

		if (happening === "delay ends" && delaying) {
			delaying = false
			send(ScrollEvent.DelayEnded())
		}

		if (happening === "oldest lift ends") endLift(0)

		if (happening === "newest lift ends") endLift(lifts.length - 1)

		if (Str.startsWith("resize")(happening) && watching) send(ScrollEvent.Resized())

		if (happening === "resize, and the text fits" && watching) {
			scrolling = false
			send(ScrollEvent.CannotScroll())
		}
	}

	return {
		happen,
		isActive: () => hovered || focused,
		isScrolling: () => scrolling,
		isWaiting: () => delaying || lifts.length > 0,
	}
}

const enoughRunsForStaleLifts = { arbitrary: { runs: 2000 } }

describe("a card's scroll, whatever happens in whatever order", () => {
	it.prop(
		"runs only while the card is hovered or focused",
		[happeningsArb],
		([happenings]) => {
			const card = makeSimulatedCard()

			for (const happening of happenings) {
				card.happen(happening)

				if (card.isScrolling()) expect(card.isActive()).toBe(true)
			}
		},
		enoughRunsForStaleLifts,
	)

	it.prop(
		"starts once the waits are over on a card still hovered or focused",
		[happeningsArb, Arbitrary.schema(Schema.Literals(["enter", "focus"]))],
		([happenings, arrival]) => {
			const card = makeSimulatedCard()

			for (const happening of happenings) card.happen(happening)
			card.happen(arrival)
			card.happen("delay ends")

			while (card.isWaiting()) card.happen("oldest lift ends")

			expect(card.isScrolling()).toBe(true)
		},
		enoughRunsForStaleLifts,
	)

	it.prop(
		"never starts again once the pointer and focus are gone",
		[happeningsArb],
		([happenings]) => {
			const card = makeSimulatedCard()

			for (const happening of happenings) card.happen(happening)
			card.happen("leave")
			card.happen("blur")
			card.happen("delay ends")

			while (card.isWaiting()) card.happen("oldest lift ends")
			card.happen("resize")

			expect(card.isScrolling()).toBe(false)
		},
		enoughRunsForStaleLifts,
	)
})
