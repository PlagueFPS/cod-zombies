import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

/** A bar filled to `value` percent. */
export const Progress = <M>(
	h: Html.H<M>,
	{ value, label, class: className }: Styled & { readonly value: number; readonly label: string },
) =>
	h.div
		.class(cn("relative flex h-1 w-full overflow-x-hidden rounded-full bg-muted", className))
		.attrs({
			role: "progressbar",
			"aria-label": label,
			"aria-valuemin": "0",
			"aria-valuemax": "100",
			"aria-valuenow": String(value),
		})
		.children(h.div.class("h-full bg-primary").style({ width: `${value}%` }))
