import type { ReactNode } from "react"
import { cn } from "cn"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useCanHover } from "@/hooks/use-mobile"

/** `inline` lays the trigger out as an inline flex row; the others add a gap. */
type TriggerVariant = "default" | "inline" | "inlineTight" | "inlineWide"

interface ResponsiveHoverCardProps {
	trigger: ReactNode
	children: ReactNode
	/** Classes for the card, after `w-sm`. */
	className?: string
	variant?: TriggerVariant
}

/** A guide tooltip: a hover card with a mouse or trackpad, a tap-to-open popover on touch screens. */
export function ResponsiveHoverCard({
	trigger,
	children,
	className,
	variant = "default",
}: ResponsiveHoverCardProps) {
	const canHover = useCanHover()

	const triggerClassName = cn("group relative cursor-default", {
		"inline-flex items-baseline justify-center align-baseline": variant !== "default",
		"gap-0.5": variant === "inlineTight",
		"gap-1": variant === "inlineWide",
	})

	if (canHover)
		return (
			<HoverCard>
				<HoverCardTrigger className={triggerClassName}>{trigger}</HoverCardTrigger>
				<HoverCardContent side="top" className={cn("w-sm", className)}>
					{children}
				</HoverCardContent>
			</HoverCard>
		)

	return (
		<Popover>
			<PopoverTrigger className={triggerClassName}>{trigger}</PopoverTrigger>
			<PopoverContent side="top" className={cn("w-sm", className)}>
				{children}
			</PopoverContent>
		</Popover>
	)
}
