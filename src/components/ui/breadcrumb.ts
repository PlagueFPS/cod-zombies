import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { MoreHorizontal, Slash } from "lucide"
import { Icon } from "@/components/icons/icon"

export const Breadcrumb = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.nav.class(cn(className)).attr("aria-label", "breadcrumb")

export const BreadcrumbList = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.ol.class(
		cn("flex flex-wrap items-center gap-1.5 text-sm break-words text-muted-foreground", className),
	)

export const BreadcrumbItem = <M>(h: Html.H<M>) => h.li.class(cn("inline-flex items-center gap-1"))

export const BreadcrumbSeparator = <M>(h: Html.H<M>) =>
	h.li
		.class(cn("[&>svg]:size-3.5"))
		.attrs({ role: "presentation", "aria-hidden": "true" })
		.children(Icon(h, Slash))

export const BreadcrumbEllipsis = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.span
		.class(cn("flex size-5 items-center justify-center [&>svg]:size-4", className))
		.attrs({ role: "presentation", "aria-hidden": "true" })
		.children(Icon(h, MoreHorizontal), h.span.class(cn("sr-only")).children("More"))
