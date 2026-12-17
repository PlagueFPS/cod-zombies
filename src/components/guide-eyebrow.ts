import type { ContentState } from "@/types/data"
import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Option } from "effect"
import { StatusTag } from "@/components/custom-badges"

/**
 * Separator dot for a row of facts. `caps` lifts it 1px to the middle of uppercase text, whose letters
 * sit above the center of the line box.
 */
export const Dot = <M>(
	h: Html.H<M>,
	{ caps = false, class: className }: Styled & { readonly caps?: boolean } = {},
) =>
	h.span
		.class(
			cn("size-[3px] shrink-0 rounded-full bg-foreground/35", caps && "-translate-y-px", className),
		)
		.attr("aria-hidden", "true")

interface GuideEyebrowOptions extends Styled {
	readonly game: string
	/** Side quests and relics belong to a map; it follows the game in the map color. */
	readonly map?: string | undefined
	readonly state: Option.Option<ContentState>
	/** `center` centers the game and map alone: the tag hangs off the right, or sits above on phones. */
	readonly align?: "start" | "center"
}

/** The line above a detail page's title: the game, its map, and the status tag. */
export const GuideEyebrow = <M>(
	h: Html.H<M>,
	{ game, map, state, align = "start", class: className }: GuideEyebrowOptions,
) => {
	const tag = Option.getOrNull(state)

	const line = [
		h.span.class(cn("text-brand-700 dark:text-brand-500")).children(game),
		map !== undefined && Dot(h),
		map !== undefined && h.span.class(cn("text-map-label")).children(map),
	]

	const text = "text-[13px] font-medium"

	if (align === "center")
		return h.div.class(cn("flex flex-col items-center gap-2", className)).children(
			tag !== null && StatusTag(h, { state: tag, class: cn("sm:hidden") }),
			h.div.class(cn("relative flex items-center gap-x-3", text)).children(
				...line,
				tag !== null &&
					StatusTag(h, {
						state: tag,
						class: cn("absolute top-1/2 left-full ml-3 hidden -translate-y-1/2 sm:inline-flex"),
					}),
			),
		)

	return h.div
		.class(cn("flex flex-wrap items-center gap-x-3 gap-y-2", text, className))
		.children(...line, tag !== null && StatusTag(h, { state: tag }))
}
