import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { classTable } from "@/lib/class-table"

const orientations = classTable({
	horizontal:
		"[&>[data-slot]]:rounded-r-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-lg! [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0",
	vertical:
		"flex-col [&>[data-slot]]:rounded-b-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-b-lg! [&>[data-slot]~[data-slot]]:rounded-t-none [&>[data-slot]~[data-slot]]:border-t-0",
})

/** Joins the borders of the buttons in it. Each one needs a `data-slot`, which `Button` sets. */
export const ButtonGroup = <M>(
	h: Html.H<M>,
	{
		class: className,
		orientation = "horizontal",
	}: Styled & { readonly orientation?: keyof typeof orientations } = {},
) =>
	h.div
		.class(
			cn(
				"flex w-fit items-stretch has-[>[data-slot=button-group]]:gap-2 [&>*]:focus-visible:relative [&>*]:focus-visible:z-10 [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
				orientations[orientation],
				className,
			),
		)
		.attrs({ role: "group", "data-slot": "button-group" })
