import type { ReactNode } from "react"
import { cn } from "cn"
import { TooltipEyebrow } from "@/components/tooltip-card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useCanHover } from "@/hooks/use-mobile"

/**
 * A detail behind a line of text, such as why a completion time varies. It's a small guide tooltip:
 * a popover, so it opens on hover and also on tap, where a plain tooltip never opens.
 */
export function InfoTooltip({
	label,
	content,
	children,
	className,
}: {
	/** The line above the content, and the card's name for screen readers. */
	label: string
	content: ReactNode
	/** The text that opens it. */
	children: ReactNode
	className?: string | undefined
}) {
	const canHover = useCanHover()

	return (
		<Popover>
			<PopoverTrigger
				openOnHover={canHover}
				delay={300}
				className={cn(
					"inline-flex cursor-help items-center gap-1 rounded-sm text-left text-sm text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
					className,
				)}
			>
				{children}
			</PopoverTrigger>
			<PopoverContent
				side="bottom"
				aria-label={label}
				className="w-fit max-w-72 gap-1 rounded-xl px-4 py-3 shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid"
			>
				<TooltipEyebrow items={[{ label, className: "text-muted-foreground" }]} />
				<p className="text-[13px] leading-5 text-pretty">{content}</p>
			</PopoverContent>
		</Popover>
	)
}
