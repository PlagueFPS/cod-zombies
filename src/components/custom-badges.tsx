import type { ContentState } from "@/types/data"
import { cn } from "cn"

const statusTagTone = {
	New: "tag-success",
	"Coming Soon": "tag-info",
} satisfies Record<ContentState, `tag-${string}`>

/** A listing card's New / Coming Soon flag: a square-cornered tinted tag, not a pill. */
export const StatusTag = ({
	className,
	state,
}: {
	className?: string | undefined
	state: ContentState
}) => (
	<span
		className={cn(
			"inline-flex h-5 shrink-0 items-center rounded-[4px] px-1.5 text-[11px] font-semibold tracking-[0.05em] whitespace-nowrap uppercase",
			statusTagTone[state],
			className,
		)}
	>
		{state}
	</span>
)
