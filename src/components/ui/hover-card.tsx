import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card"
import { cn } from "cn"
import { Effect, Fiber, Predicate } from "effect"
import { useSyncExternalStore } from "react"

/*
 * Base UI's preview card has no delay group, so this one is shared by every hover card.
 * Once a card has opened, the next one opens at once if the pointer reaches it within
 * WARM_WINDOW, so scanning a row of guide tooltips doesn't wait on each one.
 */
const WARM_WINDOW = "400 millis"

let isWarm = false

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

const useIsWarm = () =>
	useSyncExternalStore(
		subscribeWarm,
		() => isWarm,
		() => false,
	)

function HoverCard({ onOpenChange, ...props }: PreviewCardPrimitive.Root.Props) {
	return (
		<PreviewCardPrimitive.Root
			data-slot="hover-card"
			onOpenChange={(open, details) => {
				if (Predicate.isNotUndefined(coolDown)) Effect.runFork(Fiber.interrupt(coolDown))

				if (open) setWarm(true)
				else
					coolDown = Effect.runFork(
						Effect.sleep(WARM_WINDOW).pipe(Effect.andThen(Effect.sync(() => setWarm(false)))),
					)

				onOpenChange?.(open, details)
			}}
			{...props}
		/>
	)
}

function HoverCardTrigger({ delay = 200, ...props }: PreviewCardPrimitive.Trigger.Props) {
	const warm = useIsWarm()

	return (
		<PreviewCardPrimitive.Trigger
			data-slot="hover-card-trigger"
			delay={warm ? 0 : delay}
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
