import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Effect, FiberHandle } from "effect"
import { Mount } from "effect/ui"
import { HtmlSubscription } from "effect/ui/html"
import {
	loopPose,
	type Pose,
	restingAt,
	RETURN_MS,
	returnPose,
} from "@/components/cards/scroll-motion"
import { atRest, ScrollEvent, step } from "@/components/cards/scroll-state"
import { classTable } from "@/utils/class-table"
import { REDUCED_MOTION } from "@/utils/constants"

/** Wait before scrolling, so a cursor passing over the card doesn't set the text moving. */
const START_DELAY = "900 millis"

const MOUSE = "(hover: hover) and (pointer: fine)"

/** Each clamp pairs the viewport height with the text's line clamp, spelled out so Tailwind sees them. */
const CLAMP = classTable({
	2: { viewport: "max-h-[2lh]", text: "line-clamp-2" },
	3: { viewport: "max-h-[3lh]", text: "line-clamp-3" },
} as const)

const scrollWhileActive = Effect.fnUntraced(function* (
	viewport: HTMLElement,
	text: HTMLElement,
	trigger: HTMLElement,
) {
	const media = yield* HtmlSubscription.MediaQueries
	const frames = yield* HtmlSubscription.AnimationFrames
	const restartWait = yield* FiberHandle.makeRuntime<never>()
	const signal = yield* Effect.abortSignal
	let state = atRest
	let resizes: ResizeObserver | undefined
	let stopFrames = () => {}

	let restX = 0
	let restY = 0
	let pose = restingAt(restY)

	const reducedMotion = () => media.matches(REDUCED_MOTION) === true

	const everyFrame = (draw: (elapsed: number) => void) => {
		stopFrames()
		const started = frames.now()
		stopFrames = frames.listen(now => draw(Math.max(0, now - started)))
	}

	const show = (next: Pose) => {
		pose = next
		text.style.transform = `translate(${restX}px, ${pose.y}px)`
		text.style.opacity = String(pose.opacity)
		viewport.style.setProperty("--edge-fade", `${pose.edgeFade}px`)
	}

	const clamp = () => {
		stopFrames()
		text.removeAttribute("data-scrolling")
		text.style.removeProperty("transform")
		text.style.removeProperty("opacity")
		viewport.style.removeProperty("--edge-fade")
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
		clamp()
		watchSize()

		// Reduced motion can be switched on during the delay.
		if (reducedMotion()) return send(ScrollEvent.CannotScroll())

		// Unclamp first, so the full text height can be measured against the clamped viewport.
		text.setAttribute("data-scrolling", "")
		const distance = text.offsetHeight - viewport.clientHeight

		if (distance <= 1) {
			clamp()

			return send(ScrollEvent.CannotScroll())
		}

		// The GPU draws moving text as an image, which blurs off the pixel grid. Both holds snap to whole
		// device pixels, each on its own, as display scaling can end a whole CSS distance mid-pixel.
		const { x, y } = text.getBoundingClientRect()
		const bottom = snap(y - distance, y)
		restX = snap(x, x)
		restY = snap(y, y)

		show(restingAt(restY))
		everyFrame(elapsed => show(loopPose(elapsed, restY, bottom)))
	}

	const returnToTop = () => {
		unwatchSize()

		if (pose.y === restY && pose.opacity === 1) return clamp()
		const from = pose

		everyFrame(elapsed => {
			if (elapsed < RETURN_MS) show(returnPose(elapsed, from, restY))
			else clamp()
		})
	}

	/** The card's hover lift, if it's still moving. Measuring mid-lift would snap to the wrong pixels. */
	const cardLift = () =>
		Arr.filter(
			trigger.getAnimations({ subtree: true }),
			// Tailwind's `-translate-y-1` transitions the `translate` property.
			a => a instanceof CSSTransition && a.transitionProperty === "translate",
		)

	const wait = Effect.sleep(START_DELAY).pipe(
		Effect.andThen(
			Effect.suspend(() =>
				Effect.forEach(cardLift(), lift => Effect.exit(Effect.tryPromise(() => lift.finished)), {
					concurrency: "unbounded",
					discard: true,
				}),
			),
		),
		Effect.andThen(Effect.sync(() => send(ScrollEvent.WaitEnded()))),
	)

	const run = {
		None: () => {},
		RestartWait: () => {
			if (reducedMotion()) send(ScrollEvent.CannotScroll())
			else restartWait(wait)
		},
		Rest: unwatchSize,
		RestartScroll: restartScroll,
		ReturnToTop: returnToTop,
	}

	const send = (event: ScrollEvent) => {
		const [next, command] = step(state, event)
		state = next
		run[command]()
	}

	const listen = (type: "mouseenter" | "mouseleave" | "focus" | "blur", event: () => ScrollEvent) =>
		trigger.addEventListener(type, () => send(event()), { signal })

	// A tap on a touch screen fires mouseenter too; only a real hover should scroll.
	listen("mouseenter", () => ScrollEvent.Hovered({ on: media.matches(MOUSE) === true }))
	listen("mouseleave", () => ScrollEvent.Hovered({ on: false }))
	listen("focus", () => ScrollEvent.Focused({ on: trigger.matches(":focus-visible") }))
	listen("blur", () => ScrollEvent.Focused({ on: false }))

	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			unwatchSize()
			clamp()
		}),
	)

	return yield* Effect.never
})

const ScrollOnHover = Mount.make("ScrollOnHover", {}, (viewport: HTMLElement) => {
	const text = viewport.firstElementChild
	const trigger = viewport.closest("a")

	return text instanceof HTMLElement && trigger !== null
		? Effect.scoped(scrollWhileActive(viewport, text, trigger))
		: Effect.never
})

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
		.children(
			h.span
				.class(
					cn(
						CLAMP[lines].text,
						"data-scrolling:line-clamp-none data-scrolling:will-change-transform",
					),
				)
				.children(text),
		)
