import type { Styled } from "@/types/styled"
import type { Slot } from "@/types/view"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { Tabs as TabsPrimitive } from "effect/ui/kit"

export interface TabsOptions<M> extends Styled {
	/** Names the list for screen readers. */
	readonly label: string
	readonly value: string
	readonly tabs: ReadonlyArray<{ readonly value: string; readonly label: string }>
	/** Styles the box around the tabs. */
	readonly listClass?: string
	/** What the active tab shows, when that sits right under the tabs. `panelClass` styles its box. */
	readonly panel?: Slot<M>
	readonly panelClass?: string
	readonly onSelect: (value: string) => M | undefined
}

const tabClass = cn(
	"relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-[color,background-color,border-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	"data-active:bg-background data-active:text-foreground data-active:shadow-sm dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
)

/** A row of tabs that picks one of a few views. */
export const Tabs = <M>(
	h: Html.H<M>,
	{
		label,
		value,
		tabs,
		onSelect,
		panel,
		panelClass = "",
		listClass,
		class: className,
	}: TabsOptions<M>,
) =>
	TabsPrimitive(h, {
		props: { value, tabs: Arr.map(tabs, ({ value }) => ({ value })) },
		onEmit: { Selected: ({ value }) => onSelect(value) },
		view: parts =>
			parts
				.root(h.div.class(cn("flex flex-col gap-2", className)))
				.attr("data-slot", "tabs")
				.children(
					parts
						.list(
							h.div.class(
								cn(
									"inline-flex w-fit items-center justify-center rounded-lg bg-muted p-[3px] text-muted-foreground",
									listClass,
								),
							),
						)
						.attrs({ "data-slot": "tabs-list", "aria-label": label })
						.children(
							...Arr.map(tabs, ({ value, label }) =>
								parts
									.tab({ element: h.button.class(tabClass), value })
									.attr("data-slot", "tabs-trigger")
									.children(label),
							),
						),
					panel !== undefined &&
						parts.panel({ element: h.div.class(panelClass), value })?.children(panel),
				),
	})
