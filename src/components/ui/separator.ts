import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export const Separator = <M>(
	h: Html.H<M>,
	{
		class: className,
		orientation = "horizontal",
	}: Styled & { readonly orientation?: "horizontal" | "vertical" } = {},
) =>
	h.div
		.class(
			cn(
				"shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
				className,
			),
		)
		.attrs({
			role: "separator",
			"aria-orientation": orientation,
			"data-slot": "separator",
			"data-orientation": orientation,
		})
