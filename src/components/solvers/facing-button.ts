import type { Html } from "effect/ui/html"
import { cn } from "cn"

interface FacingButtonOptions {
	/** What turns, such as `Statue`. */
	readonly part: string
	readonly label: string
	readonly facing: string
	readonly symbol: string
	/** It faces the way the puzzle wants. */
	readonly front: boolean
}

/** A block or statue that turns a quarter on each click, with an arrow for where it faces. */
export const FacingButton = <M>(
	h: Html.H<M>,
	{ part, label, facing, symbol, front }: FacingButtonOptions,
) =>
	h.button
		.class(
			cn(
				"flex h-22 flex-col items-center justify-center gap-0.5 rounded-xl border border-border/80 bg-background/60 text-sm transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100",
				"hover:border-foreground/25 hover:bg-muted/60",
				front &&
					"border-primary/70 bg-primary/12 shadow-xs ring-1 ring-primary/30 hover:bg-primary/15",
			),
		)
		.attrs({ type: "button", "aria-label": `${part} ${label}, facing ${facing}` })
		.children(
			h.span
				.class(cn("text-2xl leading-none", front ? "text-primary" : "text-foreground"))
				.children(symbol),
			h.span.class(cn("text-xs font-semibold text-foreground")).children(label),
			h.span
				.class(
					cn("text-xs capitalize", front ? "font-medium text-primary" : "text-muted-foreground"),
				)
				.children(facing),
		)
