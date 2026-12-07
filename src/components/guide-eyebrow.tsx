import type { ContentState } from "@/types/data"
import { cn } from "cn"
import { Option } from "effect"
import { StatusTag } from "@/components/custom-badges"

/**
 * Separator dot for a row of facts. `caps` lifts it 1px to the middle of uppercase text, whose letters
 * sit above the center of the line box.
 */
export function Dot({
	caps = false,
	className,
}: {
	caps?: boolean
	className?: string | undefined
}) {
	return (
		<span
			aria-hidden
			className={cn(
				"size-[3px] shrink-0 rounded-full bg-foreground/35",
				caps && "-translate-y-px",
				className,
			)}
		/>
	)
}

interface GuideEyebrowProps {
	game: string
	/** Side quests and relics belong to a map; it follows the game in the map color. */
	map?: string | undefined
	state: Option.Option<ContentState>
	/**
	 * `center` keeps the game · map line centered on its own: the tag hangs off its right edge,
	 * and sits on its own line above it on phones.
	 */
	align?: "start" | "center"
	className?: string
}

/** The line above a detail page's title: the game, its map, and the status tag. */
export function GuideEyebrow({ game, map, state, align = "start", className }: GuideEyebrowProps) {
	const tag = Option.getOrNull(state)

	const line = (
		<>
			<span className="text-brand-700 dark:text-brand-500">{game}</span>
			{map !== undefined && (
				<>
					<Dot caps />
					<span className="text-map-label">{map}</span>
				</>
			)}
		</>
	)

	const text = "text-xs font-semibold tracking-[0.1em] uppercase"

	if (align === "center")
		return (
			<div className={cn("flex flex-col items-center gap-2", className)}>
				{tag !== null && <StatusTag state={tag} className="sm:hidden" />}
				<div className={cn("relative flex items-center gap-x-3", text)}>
					{line}
					{tag !== null && (
						<StatusTag
							state={tag}
							className="absolute top-1/2 left-full ml-3 hidden -translate-y-1/2 sm:inline-flex"
						/>
					)}
				</div>
			</div>
		)

	return (
		<div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", text, className)}>
			{line}
			{tag !== null && <StatusTag state={tag} />}
		</div>
	)
}
