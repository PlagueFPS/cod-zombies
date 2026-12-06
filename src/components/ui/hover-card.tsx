import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card"
import { cn } from "cn"
import { Effect, Fiber, Predicate } from "effect"
import { useEffect, useRef, useSyncExternalStore } from "react"

/*
 * Base UI's preview card has no delay group, so this one is shared by every hover card.
 * While any card is open, and for WARM_WINDOW after the last one closes, the next card
 * opens at once, so scanning a row of guide tooltips doesn't wait on each one.
 */
const WARM_WINDOW = "400 millis"

let isWarm = false

let openCards = 0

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

function HoverCard({ onOpenChange, ...props }: PreviewCardPrimitive.Root.Props) {
	const isOpen = useRef(false)

	// Counts open cards, so a card that finishes closing doesn't cool the group while another is open.
	const track = (open: boolean) => {
		if (isOpen.current === open) return

		isOpen.current = open
		openCards += open ? 1 : -1

		if (Predicate.isNotUndefined(coolDown)) Effect.runFork(Fiber.interrupt(coolDown))

		if (openCards > 0) setWarm(true)
		else
			coolDown = Effect.runFork(
				Effect.sleep(WARM_WINDOW).pipe(Effect.andThen(Effect.sync(() => setWarm(false)))),
			)
	}

	// A card unmounted while open (e.g. on navigation) must not stay counted.
	useEffect(() => () => track(false), [])

	return (
		<PreviewCardPrimitive.Root
			data-slot="hover-card"
			onOpenChange={(open, details) => {
				track(open)
				onOpenChange?.(open, details)
			}}
			{...props}
		/>
	)
}

// A button by default: Base UI's `<a>` has no href, so keyboard users couldn't focus it to open the card.
function HoverCardTrigger({
	delay = 200,
	render = <button type="button" />,
	...props
}: PreviewCardPrimitive.Trigger.Props) {
	const warm = useSyncExternalStore(
		subscribeWarm,
		() => isWarm,
		() => false,
	)

	return (
		<PreviewCardPrimitive.Trigger
			data-slot="hover-card-trigger"
			delay={warm ? 0 : delay}
			render={render}
			{...props}
		/>
	)
}

function HoverCardContent({
	className,
	side = "bottom",
	sideOffset = 4,
	align = "center",
	alignOffset = 4,
	...props
}: PreviewCardPrimitive.Popup.Props &
	Pick<PreviewCardPrimitive.Positioner.Props, "align" | "alignOffset" | "side" | "sideOffset">) {
	return (
		<PreviewCardPrimitive.Portal data-slot="hover-card-portal">
			<PreviewCardPrimitive.Positioner
				align={align}
				alignOffset={alignOffset}
				side={side}
				sideOffset={sideOffset}
				// Keep clear of the 64px sticky header and the screen edges; Base UI flips or shifts to fit.
				collisionPadding={{ top: 72, right: 8, bottom: 8, left: 8 }}
				className="isolate z-50"
			>
				<PreviewCardPrimitive.Popup
					data-slot="hover-card-content"
					className={cn(
						"z-50 max-h-(--available-height) w-64 max-w-(--available-width) origin-(--transform-origin) overflow-y-auto rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 ease-out data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
						className,
					)}
					{...props}
				/>
			</PreviewCardPrimitive.Positioner>
		</PreviewCardPrimitive.Portal>
	)
}

export { HoverCard, HoverCardTrigger, HoverCardContent }
