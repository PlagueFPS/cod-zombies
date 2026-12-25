import { it } from "@effect/vitest"
import { Arbitrary, Schema } from "effect"
import { describe, expect } from "vite-plus/test"
import { atRest, ScrollEvent, step } from "@/components/cards/scroll-state"

const Happening = Schema.Literals([
	"enter",
	"leave",
	"focus",
	"blur",
	"wait ends",
	"resize",
	"resize, and the text fits",
])

type Happening = typeof Happening.Type

const happeningsArb = Arbitrary.array(Arbitrary.schema(Happening), { maxLength: 60 })

const makeSimulatedCard = () => {
	let state = atRest
	let hovered = false
	let focused = false
	let waiting = false
	let watching = false
	let scrolling = false

	const send = (event: ScrollEvent) => {
		const [next, command] = step(state, event)
		state = next

		if (command === "RestartWait") waiting = true

		if (command === "Rest") watching = false

		if (command === "RestartScroll") {
			scrolling = true
			watching = true
		}

		if (command === "ReturnToTop") {
			scrolling = false
			watching = false
		}
	}

	const happen = (happening: Happening) => {
		if (happening === "enter" || happening === "leave") {
			hovered = happening === "enter"
			send(ScrollEvent.Hovered({ on: hovered }))
		}

		if (happening === "focus" || happening === "blur") {
			focused = happening === "focus"
			send(ScrollEvent.Focused({ on: focused }))
		}

		if (happening === "wait ends" && waiting) {
			waiting = false
			send(ScrollEvent.WaitEnded())
		}

		if (happening === "resize" && watching) send(ScrollEvent.Resized())

		if (happening === "resize, and the text fits" && watching) {
			send(ScrollEvent.Resized())
			scrolling = false
			send(ScrollEvent.CannotScroll())
		}
	}

	return { happen, isActive: () => hovered || focused, isScrolling: () => scrolling }
}

const options = { arbitrary: { runs: 1000 } }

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
		options,
	)

	it.prop(
		"starts once the wait is over on a card still hovered or focused",
		[happeningsArb, Arbitrary.schema(Schema.Literals(["enter", "focus"]))],
		([happenings, arrival]) => {
			const card = makeSimulatedCard()

			for (const happening of happenings) card.happen(happening)
			card.happen(arrival)
			card.happen("wait ends")

			expect(card.isScrolling()).toBe(true)
		},
		options,
	)

	it.prop(
		"never starts again once the pointer and focus are gone",
		[happeningsArb],
		([happenings]) => {
			const card = makeSimulatedCard()

			for (const happening of happenings) card.happen(happening)
			card.happen("leave")
			card.happen("blur")
			card.happen("wait ends")
			card.happen("resize")

			expect(card.isScrolling()).toBe(false)
		},
		options,
	)
})
