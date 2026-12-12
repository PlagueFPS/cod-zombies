import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export const Card = <M>(
	h: Html.H<M>,
	{ class: className, size = "default" }: Styled & { size?: "default" | "sm" },
) =>
	h.div
		.class(
			cn(
				"group/card flex flex-col gap-4 overflow-hidden rounded-xl bg-card py-4 text-sm text-card-foreground ring-1 ring-foreground/10 has-[>img:first-child]:pt-0 data-[size=sm]:gap-3 data-[size=sm]:py-3 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl",
				className,
			),
		)
		.attrs({ "data-slot": "card", "data-size": size })

export const CardHeader = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div
		.class(
			cn(
				"group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-4 group-data-[size=sm]/card:px-3 has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-4 group-data-[size=sm]/card:[.border-b]:pb-3",
				className,
			),
		)
		.attr("data-slot", "card-header")

export const CardTitle = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div
		.class(cn("text-base leading-snug font-medium group-data-[size=sm]/card:text-sm", className))
		.attr("data-slot", "card-title")

export const CardDescription = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div.class(cn("text-sm text-muted-foreground", className)).attr("data-slot", "card-description")

export const CardContent = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div
		.class(cn("px-4 group-data-[size=sm]/card:px-3", className))
		.attr("data-slot", "card-content")
