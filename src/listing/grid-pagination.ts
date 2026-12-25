import type { Html } from "effect/ui/html"
import type { IconNode } from "lucide"
import { cn } from "cn"
import { Array as Arr, Number as Num } from "effect"
import { ArrowLeft, ArrowRight } from "lucide"
import { Icon } from "@/components/icons/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { buttonClass } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Tooltip } from "@/components/ui/tooltip"

interface GridPaginationOptions {
	readonly page: number
	readonly totalPages: number
	readonly href: (page: number) => string
}

/** The pages to link. `null` marks skipped ones, so 4 then 12 doesn't read as neighbors. */
export const pageNumbers = (page: number, totalPages: number): ReadonlyArray<number | null> => {
	if (totalPages <= 5) return Arr.range(1, totalPages)

	const middle = Num.clamp(page, { minimum: 3, maximum: totalPages - 2 })

	return [
		1,
		...(middle > 3 ? [null] : []),
		middle - 1,
		middle,
		middle + 1,
		...(middle < totalPages - 2 ? [null] : []),
		totalPages,
	]
}

export const GridPagination = <M>(
	h: Html.H<M>,
	{ page, totalPages, href }: GridPaginationOptions,
) => {
	const style = { variant: "outline", size: "sm" } as const

	// `data-slot` keeps the group's joined borders.
	const pageLink = (to: number) =>
		h.a.key(`page ${to}`).attrs({
			href: href(to),
			"data-slot": "button",
			"aria-label": `Page ${to}`,
			"data-press-nav": "",
		})

	const step = (label: string, icon: IconNode, to: number, keys: string) => {
		const arrow = buttonClass({ variant: "outline", size: "icon-sm" })

		return ButtonGroup(h).children(
			!Num.between(to, { minimum: 1, maximum: totalPages })
				? h.button
						.class(arrow)
						.attrs({ type: "button", "data-slot": "button", "aria-label": label })
						.disabled(true)
						.children(Icon(h, icon))
				: Tooltip(h, {
						key: label,
						trigger: pageLink(to).attr("aria-label", label).class(arrow).children(Icon(h, icon)),
						content: TooltipShortcut(h, { label: `${label} page`, keys }),
					}),
		)
	}

	return ButtonGroup(h, { class: cn("mx-auto") }).children(
		step("Previous", ArrowLeft, page - 1, "ArrowLeft"),
		ButtonGroup(h).children(
			...Arr.map(pageNumbers(page, totalPages), (entry, index) =>
				entry === null
					? h.span
							.key(`gap ${index}`)
							.class(
								buttonClass({ ...style, class: cn("pointer-events-none text-muted-foreground") }),
							)
							.attrs({ "aria-hidden": "true", "data-slot": "button" })
							.children("…")
					: pageLink(entry)
							.class(
								buttonClass({ ...style, class: cn(entry === page ? "text-primary" : undefined) }),
							)
							.attr("aria-current", entry === page ? "page" : undefined)
							.children(String(entry)),
			),
		),
		step("Next", ArrowRight, page + 1, "ArrowRight"),
	)
}
