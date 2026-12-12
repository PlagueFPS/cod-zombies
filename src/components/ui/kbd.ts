import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export const Kbd = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.kbd
		.class(
			cn(
				"pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none [&_svg:not([class*='size-'])]:size-3",
				className,
			),
		)
		.attr("data-slot", "kbd")

export const KbdGroup = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.kbd.class(cn("inline-flex items-center gap-1", className)).attr("data-slot", "kbd-group")
