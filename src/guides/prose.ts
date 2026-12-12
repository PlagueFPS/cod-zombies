import type { Slot } from "@/types/view"
import type { Scope } from "effect"
import type { Html, Markdown } from "effect/ui/html"
import { Match } from "effect"
import { ExternalLink as ExternalLinkIcon, Info } from "lucide"
import { ExternalLink } from "@/components/external-link"
import { Icon } from "@/components/icon"
import { LinkSVG } from "@/components/link-svg"
import { ScrollArea } from "@/components/ui/scroll-area"
import { textOf } from "@/guides/guide"
import { isInternalHref, slugify } from "@/utils/shared-functions"

const headingClass = {
	2: "mt-8 mb-4 scroll-m-36 text-2xl font-extrabold md:text-3xl lg:text-4xl xl:mt-16",
	3: "mt-8 mb-4 scroll-m-36 text-xl font-bold md:text-2xl lg:text-3xl",
	4: "mt-8 mb-4 scroll-m-36 text-lg font-semibold md:text-xl lg:text-2xl",
}

const listClass = "mt-4 rounded-sm bg-input py-2 ps-10 pe-2 dark:bg-input/20"

const textAlign = { None: undefined, Left: "left", Center: "center", Right: "right" }

/** A note that stands out from the text around it. */
export const Callout = <M>(h: Html.H<M>, ...content: ReadonlyArray<Slot<M>>) =>
	h.blockquote
		.class("mt-6 rounded-lg border border-brand-border bg-brand-surface p-4 shadow-lg")
		.children(
			h.div
				.class("flex items-start text-blockquote-foreground")
				.children(
					Icon(h, Info, "mr-2 h-lh w-5 shrink-0 text-brand"),
					h.div.class("italic").children(...content),
				),
		)

/** How a guide's Markdown looks: everything but its islands. Call it anew for each guide drawn. */
export const proseViews = <M>(): Partial<Markdown.Views<M, Scope.Scope>> => {
	// Each table scrolls on its own, so each needs a key, and a table has no name of its own.
	let tables = 0

	return {
		Heading: (h, { level, content: inlines }, content) => {
			const id = slugify(textOf(inlines))

			const link = (iconClass: string) =>
				h.a
					.attr("href", `#${id}`)
					.class(
						"group flex w-fit items-center justify-center gap-4 no-underline transition-colors hover:text-primary",
					)
					.children(
						h.span.children(content),
						h.span
							.class("hidden shrink-0 text-primary group-hover:block")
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
						.class("text-primary underline underline-offset-4 hover:no-underline")
						.children(content)
				: ExternalLink(h, {
						href: url,
						class: "inline-flex w-fit items-center no-underline",
					}).children(content, Icon(h, ExternalLinkIcon, "ml-1 h-4 w-4")),
		List: (h, { isOrdered }, items) =>
			isOrdered
				? h.ol.class(`list-decimal ${listClass}`).children(items)
				: h.ul.class(`list-disc ${listClass}`).children(items),
		Blockquote: (h, _quote, blocks) => Callout(h, ...blocks),
		ThematicBreak: h => h.hr.class("my-2"),
		Table: (h, _table, headerRow, bodyRows) =>
			h.div.class("my-8 overflow-hidden rounded-lg border shadow-xl dark:shadow-none").children(
				// Fades whichever edge has more columns past it, a quiet hint on phones that the table scrolls.
				ScrollArea(h, {
					key: `table-${tables++}`,
					fade: true,
					content: h.table
						.class("w-full caption-bottom text-sm")
						.attr("data-slot", "table")
						.children(
							h.thead
								.class("rounded-t-xl dark:border-brand-700 [&_tr]:border-b")
								.children(headerRow),
							h.tbody.class("[&_tr:last-child]:border-0").children(bodyRows),
						),
				}),
			),
		TableRow: (h, _row, cells) =>
			h.tr
				.class(
					"border-b transition-colors hover:bg-muted/50 in-[tbody]:text-brand-foreground in-[tbody]:odd:bg-brand-50 in-[tbody]:hover:bg-brand-100 dark:in-[tbody]:odd:bg-muted/10 dark:in-[tbody]:hover:bg-muted/50",
				)
				.children(cells),
		TableCell: (h, _cell, content, alignment, isHeader) =>
			(isHeader
				? h.th.class(
						"h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-brand-foreground",
					)
				: h.td.class("p-2 align-middle whitespace-nowrap").attr("data-slot", "table-cell")
			)
				.style({ textAlign: textAlign[alignment] })
				.children(content),
	}
}
