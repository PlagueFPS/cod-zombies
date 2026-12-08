import { cn } from "cn"
import { Array as Arr } from "effect"
import { Fragment } from "react"
import { Dot } from "@/components/guide-eyebrow"

export interface EyebrowItem {
	readonly label: string
	/** The item's tone, e.g. its rarity's text color. */
	readonly className?: string | undefined
}

/**
 * The line above an item tooltip's title, like a guide's game · map line: its rarity, type or kind,
 * each in its own tone. It replaces the pills that sat in the card's corners.
 */
export function TooltipEyebrow({
	items,
	className,
}: {
	items: ReadonlyArray<EyebrowItem>
	className?: string | undefined
}) {
	return (
		<div
			className={cn(
				"flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] font-semibold tracking-[0.1em] uppercase",
				className,
			)}
		>
			{Arr.map(items, (item, index) => (
				<Fragment key={item.label}>
					{index > 0 && <Dot caps className="mx-0.5" />}
					<span className={item.className}>{item.label}</span>
				</Fragment>
			))}
		</div>
	)
}
