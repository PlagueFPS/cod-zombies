import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Switch as SwitchPrimitive } from "effect/ui/kit"

interface SwitchOptions<M> extends Styled {
	/** For its label's `for`. */
	readonly id: string
	readonly checked: boolean
	readonly onToggle: (checked: boolean) => M
}

/** An on and off switch. A `Label` with its `id` names it. */
export const Switch = <M>(
	h: Html.H<M>,
	{ id, checked, onToggle, class: className }: SwitchOptions<M>,
) =>
	SwitchPrimitive(h, {
		props: { checked },
		onToggle: ({ checked }) => onToggle(checked),
		view: ({ root, thumb }) =>
			root(
				h.button.class(
					cn(
						"peer relative inline-flex h-[18.4px] w-[32px] shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-[background-color,border-color,box-shadow] outline-none after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 data-unchecked:bg-input dark:data-unchecked:bg-input/80",
						className,
					),
				),
			)
				.attrs({ id, "data-slot": "switch" })
				.children(
					thumb(
						h.span.class(
							cn(
								"pointer-events-none block size-4 rounded-full bg-background ring-0 transition-transform data-checked:translate-x-[calc(100%-2px)] data-unchecked:translate-x-0 dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground",
							),
						),
					).attr("data-slot", "switch-thumb"),
				),
	})
