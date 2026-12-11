import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { ReactNode, RefObject } from "react"
import { cn } from "cn"
import { Effect, Fiber, Predicate } from "effect"
import { useEffect, useRef, useSyncExternalStore } from "react"
import IconImage from "@/components/icon-image"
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

interface GuideTooltipProps {
	/** The item's name: the text in the guide, and the card's name for screen readers. */
	title: string
	/** The item's icon, shown before its name. Zombies and weapon builds have none. */
	image?: ImagePaths | undefined
	/**
	 * The art sits inside wide transparent padding (elixirs fill about 70% of their canvas), so it
	 * is drawn larger and pulled in by negative margins: it looks the size of the other icons and
	 * takes the same space.
	 */
	paddedArt?: boolean | undefined
	/** Text and underline color classes, e.g. a rarity's. Brand orange when left out. */
	tone?: string | undefined
	children: ReactNode
	/** Classes for the card, after its frame. */
	className?: string
}

export function GuideTooltip({
	title,
	image,
	paddedArt = false,
	tone,
	children,
	className,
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

	return (
		<Popover onOpenChange={open => track(isOpen, open)}>
			<PopoverTrigger
				openOnHover={canHover}
				delay={warm ? 0 : OPEN_DELAY}
				// Every kind of item reads the same in a sentence: one icon size, one gap, a dotted
				// underline in the item's own color that turns solid on hover.
				className="group relative inline-flex cursor-default items-baseline gap-1 align-baseline focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
			>
				{image !== undefined && (
					<IconImage
						featuredImage={image}
						alt=""
						width={24}
						height={24}
						sizes="48px"
						className={cn(
							"shrink-0 self-center object-contain",
							paddedArt ? "-m-[0.2em] size-[1.75em]" : "size-[1.35em]",
						)}
					/>
				)}
				<span
					className={cn(
						"underline decoration-dotted decoration-[1.5px] underline-offset-4 group-hover:decoration-solid",
						tone ?? "text-tooltip-foreground decoration-tooltip-foreground",
					)}
				>
					{title}
				</span>
			</PopoverTrigger>
			<PopoverContent
				side="top"
				aria-label={title}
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
