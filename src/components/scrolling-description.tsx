import type { ReactNode } from "react"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { useEffect, useRef } from "react"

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
const CLAMP = {
	2: { viewport: "max-h-[2lh]", text: "line-clamp-2" },
	3: { viewport: "max-h-[3lh]", text: "line-clamp-3" },
} as const

interface ScrollingDescriptionProps {
	children: ReactNode
	/** Lines shown at rest. */
	lines?: keyof typeof CLAMP
	className?: string
}

/**
 * A description clamped to three lines (or `lines`) that, while its card link is hovered or keyboard-focused,
 * scrolls through the rest of the text and loops, like a long item description in a game menu.
 * Short text that fits never moves. Touch screens and reduced motion keep the plain clamp.
 */
export function ScrollingDescription({
	children,
	lines = 3,
	className,
}: ScrollingDescriptionProps) {
	const viewportRef = useRef<HTMLDivElement>(null)
	const textRef = useRef<HTMLSpanElement>(null)

	useEffect(() => {
		const viewport = viewportRef.current
		const text = textRef.current
		const trigger = viewport?.closest("a") ?? null

		if (viewport === null || text === null || trigger === null) return

		let hovered = false
		let focused = false
		let startTimer: number | undefined
		let loop: Animation | undefined
		let edges: Animation | undefined
		let settle: Animation | undefined
		let settleEdges: Animation | undefined
		let resizes: ResizeObserver | undefined
		/** Where the loop starts and ends: the resting position, nudged onto whole device pixels. */
		let home = "none"
		/** Bumped on every stop, so a start still waiting for the card's lift knows it's stale. */
		let generation = 0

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

		/**
		 * Zooming or resizing while a card stays hovered or focused rewraps the text, so the measured distance and
		 * pixel snapping go stale, or the text starts or stops fitting. Watch for as long as the card is active,
		 * and start over with fresh measurements when the width changes.
		 */
		const watchSize = () => {
			if (resizes !== undefined) return

			let width = viewport.clientWidth
			resizes = new ResizeObserver(() => {
				if (viewport.clientWidth === width) return

				width = viewport.clientWidth
				clearLoop()
				start()
			})
			resizes.observe(viewport)
		}

		/** Whole device pixels, as an offset from `from` in CSS pixels. */
		const snap = (to: number, from: number) => {
			const dpr = window.devicePixelRatio

			return (Math.round(to * dpr) - from * dpr) / dpr
		}

		const start = () => {
			if (loop !== undefined) return

			clearSettle()
			watchSize()

			// Reduced motion can be switched on during the delay.
			if (reducedMotion()) {
				reset()

				return
			}

			// Unclamp first, so the full text height can be measured against the clamped viewport.
			text.setAttribute("data-scrolling", "")
			const distance = text.offsetHeight - viewport.clientHeight

			if (distance <= 1) {
				reset()

				return
			}

			const scrollMs = Math.max(MIN_SCROLL_MS, (distance / SCROLL_PX_PER_SECOND) * 1000)
			const total = scrollMs + END_HOLD_MS + FADE_MS * 2 + START_HOLD_MS
			const at = (ms: number) => ms / total
			const afterScroll = scrollMs + END_HOLD_MS
			// The moving text is drawn by the GPU as a cached image. Cards in a three-column grid sit on fractional
			// pixels (x = 1109.33 at 2560px wide), and an image placed off the pixel grid is resampled, which blurs
			// it for the whole loop. Nudging both holds by under a pixel onto whole device pixels, where the browser
			// paints the resting text anyway, keeps them exactly as sharp as the resting text. The bottom hold is
			// snapped on its own: at 125% or 150% display scaling, a whole CSS-pixel distance can end mid-pixel.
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

			// Fade the edges only while the text moves; the holds show whole lines at full strength.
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

		const startAfterLift = () => {
			const lift = cardLift()

			if (lift.length === 0) {
				start()

				return
			}

			const current = generation
			void Promise.allSettled(Arr.map(lift, a => a.finished)).then(() => {
				if (current === generation && (hovered || focused)) start()
			})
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
			startTimer = undefined
			generation++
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

			// Ease back to the top from wherever the loop was, instead of snapping.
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

		const sync = () => {
			const active = hovered || focused

			if (active && loop === undefined && startTimer === undefined) {
				if (reducedMotion()) return
				startTimer = window.setTimeout(() => {
					startTimer = undefined
					startAfterLift()
				}, START_DELAY_MS)
			} else if (!active) {
				stop()
			}
		}

		const onEnter = () => {
			// A tap on a touch screen fires mouseenter too; only a real hover should scroll.
			if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return
			hovered = true

			sync()
		}

		const onLeave = () => {
			hovered = false

			sync()
		}

		const onFocus = () => {
			focused = trigger.matches(":focus-visible")

			sync()
		}

		const onBlur = () => {
			focused = false

			sync()
		}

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
			generation++
			unwatchSize()
			clearLoop()
			clearSettle()
		}
	}, [])

	return (
		<div
			ref={viewportRef}
			className={cn(
				CLAMP[lines].viewport,
				"overflow-hidden has-data-scrolling:mask-[linear-gradient(to_bottom,transparent,#000_var(--edge-fade),#000_calc(100%-var(--edge-fade)),transparent)]",
				className,
			)}
		>
			<span ref={textRef} className={cn(CLAMP[lines].text, "data-scrolling:line-clamp-none")}>
				{children}
			</span>
		</div>
	)
}
