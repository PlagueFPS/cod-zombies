import type { Styled } from "@/types/styled"
import type { Slot } from "@/types/view"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { ScrollArea as ScrollAreaPrimitive } from "effect/ui/kit"

interface ScrollAreaOptions<M> extends Styled {
	readonly key?: string
	/** Fades the edges that have more to scroll to. */
	readonly fade?: boolean
	/** Keeps the content clear of the scrollbar. */
	readonly gutter?: boolean
	readonly content: Slot<M>
}

/** A scrolling box whose thin scrollbar shows while it is hovered or scrolled. */
export const ScrollArea = <M>(
	h: Html.H<M>,
	{ key, fade = false, gutter = false, content, class: className }: ScrollAreaOptions<M>,
) =>
	ScrollAreaPrimitive(h, {
		key,
		view: area => {
			const bar = (orientation: "vertical" | "horizontal") =>
				area.scrollbar({
					element: h.div.class(
						"m-1 flex opacity-0 transition-opacity delay-300 data-hovering:opacity-100 data-hovering:delay-0 data-hovering:duration-100 data-scrolling:opacity-100 data-scrolling:delay-0 data-scrolling:duration-100 data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:flex-col data-[orientation=vertical]:w-1.5",
					),
					thumb: h.div.class("relative flex-1 rounded-full bg-foreground/20"),
					orientation,
				})

			return area
				.root(h.div.class(cn("size-full min-h-0", className)))
				.children(
					area
						.viewport(
							h.div.class(
								cn(
									"h-full rounded-[inherit] transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background data-has-overflow-x:overscroll-x-contain",
									fade &&
										"mask-t-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-start)))] mask-r-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-end)))] mask-b-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-y-end)))] mask-l-from-[calc(100%-min(var(--fade-size),var(--scroll-area-overflow-x-start)))] [--fade-size:1.5rem]",
									gutter && "data-has-overflow-x:pb-2.5 data-has-overflow-y:pe-2.5",
								),
							),
						)
						.children(area.content(h.div).children(content)),
					bar("vertical"),
					bar("horizontal"),
				)
		},
	})
