import type { Slot } from "@/types/ui"
import type { Scope } from "effect"
import type { Html, Markdown } from "effect/ui/html"
import { cn } from "cn"
import { Match } from "effect"
import { ExternalLink as ExternalLinkIcon, Info } from "lucide"
import { ExternalLink } from "@/components/external-link"
import { Icon } from "@/components/icons/icon"
import { LinkSVG } from "@/components/icons/link-svg"
import { textOf } from "@/guides/guide"
import { classTable } from "@/utils/class-table"
import { isInternalHref, slugify } from "@/utils/format"

const headingClass = classTable({
	2: "mt-8 mb-4 scroll-m-36 text-2xl font-extrabold md:text-3xl lg:text-4xl xl:mt-16",
	3: "mt-8 mb-4 scroll-m-36 text-xl font-bold md:text-2xl lg:text-3xl",
	4: "mt-8 mb-4 scroll-m-36 text-lg font-semibold md:text-xl lg:text-2xl",
})

const listClass = cn("mt-4 rounded-sm bg-input py-2 ps-10 pe-2 dark:bg-input/20")

const textAlign = { None: undefined, Left: "left", Center: "center", Right: "right" }

/** A note that stands out from the text around it. */
export const Callout = <M>(h: Html.H<M>, ...content: ReadonlyArray<Slot<M>>) =>
	h.blockquote
		.class(cn("mt-6 rounded-lg border border-brand-border bg-brand-surface p-4 shadow-lg"))
		.children(
			h.div
				.class(cn("flex items-start text-blockquote-foreground"))
				.children(
					Icon(h, Info, cn("mr-2 h-lh w-5 shrink-0 text-brand")),
					h.div.class(cn("italic")).children(...content),
				),
		)

export const proseViews = <M>(): Partial<Markdown.Views<M, Scope.Scope>> => ({
	Heading: (h, { level, content: inlines }, content) => {
		const id = slugify(textOf(inlines))

		const link = (iconClass: string) =>
			h.a
				.attr("href", `#${id}`)
				.class(
					cn(
						"group flex w-fit items-center justify-center gap-4 no-underline transition-colors hover:text-primary",
					),
				)
				.children(
					h.span.children(content),
					h.span
						.class(cn("hidden shrink-0 text-primary group-hover:block"))
						.children(LinkSVG(h, { class: iconClass })),
				)

		return Match.value(level).pipe(
			Match.when(2, () => h.h2.id(id).class(headingClass[2]).children(link("h-5 w-5"))),
			Match.when(3, () => h.h3.id(id).class(headingClass[3]).children(link("h-4 w-4"))),
			Match.orElse(() => h.h4.id(id).class(headingClass[4]).children(link("h-4 w-4"))),
		)
	},
	Link: (h, { url }, content) =>
		isInternalHref(url)
			? h.a
					.attr("href", url)
					.class(cn("text-primary underline underline-offset-4 hover:no-underline"))
					.children(content)
			: ExternalLink(h, {
					href: url,
					class: cn("inline-flex w-fit items-center no-underline"),
				}).children(content, Icon(h, ExternalLinkIcon, cn("ml-1 h-4 w-4"))),
	List: (h, { isOrdered }, items) =>
		isOrdered
			? h.ol.class(cn("list-decimal", listClass)).children(items)
			: h.ul.class(cn("list-disc", listClass)).children(items),
	Blockquote: (h, _quote, blocks) => Callout(h, ...blocks),
	ThematicBreak: h => h.hr.class(cn("my-2")),
	Table: (h, _table, headerRow, bodyRows) =>
		h.div.class(cn("my-8 overflow-hidden rounded-lg border shadow-xl dark:shadow-none")).children(
			h.div.class(cn("scroll-fade-x overflow-x-auto")).children(
				h.table
					.class(cn("w-full caption-bottom text-sm"))
					.attr("data-slot", "table")
					.children(
						h.thead
							.class(cn("rounded-t-xl dark:border-brand-700 [&_tr]:border-b"))
							.children(headerRow),
						h.tbody.class(cn("[&_tr:last-child]:border-0")).children(bodyRows),
					),
			),
		),
	TableRow: (h, _row, cells) =>
		h.tr
			.class(
				cn(
					"border-b transition-colors hover:bg-muted/50 in-[tbody]:text-brand-foreground in-[tbody]:odd:bg-brand-50 in-[tbody]:hover:bg-brand-100 dark:in-[tbody]:odd:bg-muted/10 dark:in-[tbody]:hover:bg-muted/50",
				),
			)
			.children(cells),
	TableCell: (h, _cell, content, alignment, isHeader) =>
		(isHeader
			? h.th.class(
					cn(
						"h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-brand-foreground",
					),
				)
			: h.td.class(cn("p-2 align-middle whitespace-nowrap")).attr("data-slot", "table-cell")
		)
			.style({ textAlign: textAlign[alignment] })
			.children(content),
})
