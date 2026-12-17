import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { ArrowRight } from "lucide"
import { Icon } from "@/components/icons/icon"
import { classTable } from "@/utils/class-table"

const mobileTitleClass = classTable({ sm: "text-xl", md: "text-2xl", lg: undefined })

/** The frame of a page section, with its title row. Add the content with `.children(...)`. */
export const GridSectionHeader = <M>(
	h: Html.H<M>,
	{
		title,
		viewAllHref,
		mobileTitleSize = "lg",
	}: {
		readonly title: string
		/** The page that lists the whole section. Left out on that page itself, where the title is its `h1`. */
		readonly viewAllHref?: string | undefined
		readonly mobileTitleSize?: keyof typeof mobileTitleClass | undefined
	},
) =>
	h.div.class(cn("flex flex-wrap items-center justify-between gap-4")).children(
		(viewAllHref === undefined ? h.h1 : h.h2)
			.class(
				cn(
					"text-gradient text-3xl font-extrabold tracking-tight lg:text-6xl dark:dark-text-gradient",
					mobileTitleClass[mobileTitleSize],
				),
			)
			.children(title),
		viewAllHref !== undefined &&
			h.a
				.class(
					cn(
						"group inline-flex items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-primary",
					),
				)
				.attrs({ href: viewAllHref, "data-press-nav": "" })
				.children(
					"View All",
					Icon(
						h,
						ArrowRight,
						cn(
							"size-4 transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-1",
						),
					),
				),
	)

export const GridSection = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.section.class(cn("flex w-full flex-col justify-center gap-8", className))
