import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Effect } from "effect"
import { Mount } from "effect/ui"
import { atRest, ScrollEvent, step } from "@/components/cards/scroll-state"
import { classTable } from "@/utils/class-table"

/** Wait before scrolling, so a cursor passing over the card doesn't set the text moving. */
const START_DELAY_MS = 900

/** About reading pace for `text-sm`: one 20px line every ~1.4s. */
const SCROLL_PX_PER_SECOND = 14

const MIN_SCROLL_MS = 1200

const END_HOLD_MS = 1800

const START_HOLD_MS = 1400

const FADE_MS = 220

const RETURN_MS = 240

/** How far the top and bottom edges fade while the text moves, so lines slide in and out instead of being cut. */
const EDGE_FADE = "6px"

/** Time for the edge fades to come in as the scroll starts and go out before it stops. */
const EDGE_RAMP_MS = 250

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)"

/** Each clamp pairs the viewport height with the text's line clamp, spelled out so Tailwind sees them. */
const CLAMP = classTable({
	2: { viewport: "max-h-[2lh]", text: "line-clamp-2" },
	3: { viewport: "max-h-[3lh]", text: "line-clamp-3" },
} as const)

const scrollWhileActive = (viewport: HTMLElement, text: HTMLElement, trigger: HTMLElement) => {
	let state = atRest
	let startTimer: number | undefined
	let loop: Animation | undefined
	let edges: Animation | undefined
	let settle: Animation | undefined
	let settleEdges: Animation | undefined
	let resizes: ResizeObserver | undefined
	/** Where the loop starts and ends: the resting position, nudged onto whole device pixels. */
	let home = "none"

	const reset = () => {
		text.removeAttribute("data-scrolling")
	}

	const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

	const clearSettle = () => {
		// `cancel`, not `finish`: `finish` runs `onfinish` later, where it could clear a newer settle.
		settle?.cancel()
		settleEdges?.cancel()
		settle = undefined
		settleEdges = undefined
	}

	const clearLoop = () => {
		loop?.cancel()
		edges?.cancel()
		loop = undefined
		edges = undefined
	}

	const unwatchSize = () => {
		resizes?.disconnect()
		resizes = undefined
	}

	/** Zooming or resizing rewraps the text, so the measured distance goes stale. Start over when the width changes. */
	const watchSize = () => {
		if (resizes !== undefined) return

		let width = viewport.clientWidth
		resizes = new ResizeObserver(() => {
			if (viewport.clientWidth === width) return

			width = viewport.clientWidth
			send(ScrollEvent.Resized())
		})
		resizes.observe(viewport)
	}

	/** Whole device pixels, as an offset from `from` in CSS pixels. */
	const snap = (to: number, from: number) => {
		const dpr = window.devicePixelRatio

		return (Math.round(to * dpr) - from * dpr) / dpr
	}

	const restartScroll = () => {
		window.clearTimeout(startTimer)
		clearLoop()
		clearSettle()
		watchSize()

		// Reduced motion can be switched on during the delay.
		if (reducedMotion()) {
			reset()
			send(ScrollEvent.CannotScroll())

			return
		}

		// Unclamp first, so the full text height can be measured against the clamped viewport.
		text.setAttribute("data-scrolling", "")
		const distance = text.offsetHeight - viewport.clientHeight

		if (distance <= 1) {
			reset()
			send(ScrollEvent.CannotScroll())

			return
		}

		const scrollMs = Math.max(MIN_SCROLL_MS, (distance / SCROLL_PX_PER_SECOND) * 1000)
		const total = scrollMs + END_HOLD_MS + FADE_MS * 2 + START_HOLD_MS
		const at = (ms: number) => ms / total
		const afterScroll = scrollMs + END_HOLD_MS
		// The GPU draws moving text as an image, which blurs off the pixel grid. Both holds snap to whole
		// device pixels, each on its own, as display scaling can end a whole CSS distance mid-pixel.
		const { x, y } = text.getBoundingClientRect()
		const snapX = snap(x, x)
		const top = `translate(${snapX}px, ${snap(y, y)}px)`
		const bottom = `translate(${snapX}px, ${snap(y - distance, y)}px)`
		home = top

		// Scroll down, rest on the last lines, fade out, jump to the top, fade in, rest, repeat.
		loop = text.animate(
			[
				{ offset: 0, transform: top, opacity: 1, easing: "linear" },
				{ offset: at(scrollMs), transform: bottom, opacity: 1 },
				{ offset: at(afterScroll), transform: bottom, opacity: 1, easing: "ease" },
				{ offset: at(afterScroll + FADE_MS), transform: bottom, opacity: 0 },
				{ offset: at(afterScroll + FADE_MS), transform: top, opacity: 0, easing: "ease" },
				{ offset: at(afterScroll + FADE_MS * 2), transform: top, opacity: 1 },
				{ offset: 1, transform: top, opacity: 1 },
			],
			{ duration: total, iterations: Infinity },
		)

		const ramp = Math.min(EDGE_RAMP_MS, scrollMs / 4)
		edges = viewport.animate(
			[
				{ offset: 0, "--edge-fade": "0px" },
				{ offset: at(ramp), "--edge-fade": EDGE_FADE },
				{ offset: at(scrollMs - ramp), "--edge-fade": EDGE_FADE },
				{ offset: at(scrollMs), "--edge-fade": "0px" },
				{ offset: 1, "--edge-fade": "0px" },
			],
			{ duration: total, iterations: Infinity },
		)
	}

	/** The card's hover lift, if it's still moving. Measuring mid-lift would snap to the wrong pixels. */
	const cardLift = () =>
		Arr.filter(
			trigger.getAnimations({ subtree: true }),
			// Tailwind's `-translate-y-1` transitions the `translate` property.
			a => a instanceof CSSTransition && a.transitionProperty === "translate",
		)

	const awaitLift = () => {
		const lift = cardLift()
		const ended = ScrollEvent.LiftEnded({ lift: state.latestLift })

		if (lift.length === 0) send(ended)
		else void Promise.allSettled(Arr.map(lift, a => a.finished)).then(() => send(ended))
	}

	/** True when the loop is resting at the top, so there's nothing to ease back from. */
	const atHome = () => {
		const now = new DOMMatrix(getComputedStyle(text).transform)
		const rest = new DOMMatrix(home)

		return (
			getComputedStyle(text).opacity === "1" &&
			Math.abs(now.m41 - rest.m41) < 0.01 &&
			Math.abs(now.m42 - rest.m42) < 0.01
		)
	}

	const stop = () => {
		window.clearTimeout(startTimer)
		unwatchSize()

		if (loop === undefined) {
			// A settle still running resets when it finishes; resetting now would re-clamp mid-animation.
			if (settle === undefined) reset()

			return
		}

		if (atHome()) {
			clearLoop()
			reset()

			return
		}

		const { transform, opacity } = getComputedStyle(text)
		const edgeFade = getComputedStyle(viewport).getPropertyValue("--edge-fade")
		clearLoop()
		settleEdges = viewport.animate([{ "--edge-fade": edgeFade }, { "--edge-fade": "0px" }], {
			duration: RETURN_MS,
			easing: EASE_OUT,
		})

		const animation = text.animate(
			[
				{ transform, opacity },
				// End on the same snapped position the loop started from, so removing the animation is seamless.
				{ transform: home, opacity: 1 },
			],
			{ duration: RETURN_MS, easing: EASE_OUT },
		)

		settle = animation
		animation.onfinish = () => {
			if (settle !== animation) return

			settle = undefined
			settleEdges = undefined

			if (loop === undefined) reset()
		}
	}

	const delay = () => {
		if (reducedMotion()) send(ScrollEvent.CannotScroll())
		else startTimer = window.setTimeout(() => send(ScrollEvent.DelayEnded()), START_DELAY_MS)
	}

	const run = {
		None: () => {},
		Delay: delay,
		AwaitLift: awaitLift,
		RestartScroll: restartScroll,
		Stop: stop,
	}

	const send = (event: ScrollEvent) => {
		const [next, command] = step(state, event)
		state = next
		run[command]()
	}

	const onEnter = () => {
		// A tap on a touch screen fires mouseenter too; only a real hover should scroll.
		if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return

		send(ScrollEvent.Hovered({ on: true }))
	}

	const onLeave = () => send(ScrollEvent.Hovered({ on: false }))

	const onFocus = () => send(ScrollEvent.Focused({ on: trigger.matches(":focus-visible") }))

	const onBlur = () => send(ScrollEvent.Focused({ on: false }))

	trigger.addEventListener("mouseenter", onEnter)
	trigger.addEventListener("mouseleave", onLeave)
	trigger.addEventListener("focus", onFocus)
	trigger.addEventListener("blur", onBlur)

	return () => {
		trigger.removeEventListener("mouseenter", onEnter)
		trigger.removeEventListener("mouseleave", onLeave)
		trigger.removeEventListener("focus", onFocus)
		trigger.removeEventListener("blur", onBlur)
		window.clearTimeout(startTimer)
		state = atRest
		unwatchSize()
		clearLoop()
		clearSettle()
	}
}

const ScrollOnHover = Mount.make("ScrollOnHover", {}, (viewport: HTMLElement) =>
	Effect.acquireRelease(
		Effect.sync(() => {
			const text = viewport.firstElementChild
			const trigger = viewport.closest("a")

			return text instanceof HTMLElement && trigger !== null
				? scrollWhileActive(viewport, text, trigger)
				: () => {}
		}),
		stop => Effect.sync(stop),
	).pipe(Effect.andThen(Effect.never)),
)

/**
 * A description clamped to three lines (or `lines`) that, while its card link is hovered or keyboard-focused,
 * scrolls through the rest of the text and loops, like a long item description in a game menu.
 * Short text that fits never moves. Touch screens and reduced motion keep the plain clamp.
 */
export const ScrollingDescription = <M>(
	h: Html.H<M>,
	text: string,
	{ lines = 3, class: className }: Styled & { readonly lines?: keyof typeof CLAMP } = {},
) =>
	h.div
		.class(
			cn(
				CLAMP[lines].viewport,
				"overflow-hidden has-data-scrolling:mask-[linear-gradient(to_bottom,transparent,#000_var(--edge-fade),#000_calc(100%-var(--edge-fade)),transparent)]",
				className,
			),
		)
		.onMount(ScrollOnHover())
		.children(h.span.class(cn(CLAMP[lines].text, "data-scrolling:line-clamp-none")).children(text))
