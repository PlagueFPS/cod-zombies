import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { classTable } from "@/utils/class-table"

const base = cn(
	"flex w-fit items-stretch has-[>[data-slot=button-group]]:gap-2 [&>*]:focus-visible:relative [&>*]:focus-visible:z-10 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-lg [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
)

const orientations = classTable({
	horizontal:
		"[&>[data-slot]]:rounded-r-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-lg! [&>[data-slot]~[data-slot]]:rounded-l-none [&>[data-slot]~[data-slot]]:border-l-0",
	vertical:
		"flex-col [&>[data-slot]]:rounded-b-none [&>[data-slot]:not(:has(~[data-slot]))]:rounded-b-lg! [&>[data-slot]~[data-slot]]:rounded-t-none [&>[data-slot]~[data-slot]]:border-t-0",
})

export interface ButtonGroupStyle extends Styled {
	readonly orientation?: keyof typeof orientations | undefined
}

export const buttonGroupClass = ({
	class: className,
	orientation = "horizontal",
}: ButtonGroupStyle = {}): string => cn(base, orientations[orientation], className)

/** Joins the borders of the buttons in it. Each one needs a `data-slot`, which `Button` sets. */
export const ButtonGroup = <M>(
	h: Html.H<M>,
	{ class: className, orientation = "horizontal" }: ButtonGroupStyle = {},
) =>
	h.div
		.class(buttonGroupClass({ orientation, class: className }))
		.attrs({ role: "group", "data-slot": "button-group", "data-orientation": orientation })
