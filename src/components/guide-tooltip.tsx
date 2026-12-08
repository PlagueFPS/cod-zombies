import type { ReactNode, RefObject } from "react"
import { cn } from "cn"
import { Effect, Fiber, Predicate } from "effect"
import { useEffect, useRef, useSyncExternalStore } from "react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useCanHover } from "@/hooks/use-mobile"

/*
 * Base UI's popover has no delay group, so the guide tooltips share this one. While any
 * tooltip is open, and for WARM_WINDOW after the last one closes, the next opens on hover
 * at once, so scanning a row of them doesn't wait on each one.
 */
const OPEN_DELAY = 200

const WARM_WINDOW = "400 millis"

let isWarm = false

let openCount = 0

let coolDown: Fiber.Fiber<void> | undefined

const listeners = new Set<() => void>()

const setWarm = (next: boolean) => {
	if (isWarm === next) return

	isWarm = next
	listeners.forEach(listener => listener())
}

const subscribeWarm = (listener: () => void) => {
	listeners.add(listener)

	return () => listeners.delete(listener)
}

// Counts open tooltips, so one that finishes closing doesn't cool the group while another is open.
const track = (isOpen: RefObject<boolean>, open: boolean) => {
	if (isOpen.current === open) return

	isOpen.current = open
	openCount += open ? 1 : -1

	if (Predicate.isNotUndefined(coolDown)) Effect.runFork(Fiber.interrupt(coolDown))

	if (openCount > 0) setWarm(true)
	else
		coolDown = Effect.runFork(
			Effect.sleep(WARM_WINDOW).pipe(Effect.andThen(Effect.sync(() => setWarm(false)))),
		)
}

/** `inline` lays the trigger out as an inline flex row; the others add a gap. */
type TriggerVariant = "default" | "inline" | "inlineTight" | "inlineWide"

interface GuideTooltipProps {
	trigger: ReactNode
	/** Names the card's dialog for screen readers, e.g. the perk's title. */
	label: string
	children: ReactNode
	/** Classes for the card, after its frame. */
	className?: string
	variant?: TriggerVariant
}

/**
 * A guide tooltip. It is a popover, so its content can hold links and buttons: it opens on
 * hover with a mouse or trackpad, on tap, and on Enter, which moves focus inside it.
 */
export function GuideTooltip({
	trigger,
	label,
	children,
	className,
	variant = "default",
}: GuideTooltipProps) {
	const canHover = useCanHover()

	const isOpen = useRef(false)

	const warm = useSyncExternalStore(
		subscribeWarm,
		() => isWarm,
		() => false,
	)

	// A tooltip unmounted while open (e.g. on navigation) must not stay counted.
	useEffect(() => () => track(isOpen, false), [])

	const triggerClassName = cn("group relative cursor-default", {
		"inline-flex items-baseline justify-center align-baseline": variant !== "default",
		"gap-0.5": variant === "inlineTight",
		"gap-1": variant === "inlineWide",
	})

	return (
		<Popover onOpenChange={open => track(isOpen, open)}>
			<PopoverTrigger
				openOnHover={canHover}
				delay={warm ? 0 : OPEN_DELAY}
				className={triggerClassName}
			>
				{trigger}
			</PopoverTrigger>
			<PopoverContent
				side="top"
				aria-label={label}
				// With nothing focusable inside, Enter focuses the card itself, so it needs its own focus outline.
				className={cn(
					"w-80 gap-0 rounded-xl p-0 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid",
					className,
				)}
			>
				{children}
			</PopoverContent>
		</Popover>
	)
}
