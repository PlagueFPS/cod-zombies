import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export const Empty = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div.class(
		cn(
			"flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-lg border-dashed p-6 text-center text-balance",
			className,
		),
	)

export const EmptyHeader = <M>(h: Html.H<M>) =>
	h.div.class(cn("flex max-w-sm flex-col items-center gap-2"))

export const EmptyMedia = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div.class(
		cn(
			"mb-2 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
			className,
		),
	)

export const EmptyTitle = <M>(h: Html.H<M>) => h.div.class(cn("text-sm font-medium tracking-tight"))

export const EmptyDescription = <M>(h: Html.H<M>) =>
	h.div.class(
		cn(
			"text-sm/relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
		),
	)

export const EmptyContent = <M>(h: Html.H<M>) =>
	h.div.class(cn("flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance"))
