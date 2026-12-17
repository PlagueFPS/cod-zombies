import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Data } from "effect"
import {
	Breadcrumb,
	BreadcrumbEllipsis,
	BreadcrumbItem,
	BreadcrumbList,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { LinkMenu } from "@/components/ui/menu"

export interface Crumb {
	readonly href: string
	readonly title: string
}

export type TrailPiece = Data.TaggedEnum<{
	Link: { readonly link: Crumb }
	/** Stands in for the links left out on a phone, which its menu lists. */
	Ellipsis: { readonly links: ReadonlyArray<Crumb> }
}>

const TrailPiece = Data.taggedEnum<TrailPiece>()

/** A leaf label longer than this drops the first link on a phone, so more of the trail fits on one line. */
export const LONG_LAST_LABEL_CHARS = 24

const fullTrail = (links: ReadonlyArray<Crumb>): ReadonlyArray<TrailPiece> =>
	Arr.map(links, link => TrailPiece.Link({ link }))

/** The trail that fits a phone: the links between the first and the last collapse into an ellipsis. */
export const collapsedTrail = (links: ReadonlyArray<Crumb>): ReadonlyArray<TrailPiece> => {
	if (!Arr.isReadonlyArrayNonEmpty(links) || links.length < 3) return fullTrail(links)

	const last = Arr.lastNonEmpty(links)
	const leading = last.title.length >= LONG_LAST_LABEL_CHARS ? [] : Arr.take(links, 1)
	const hidden = Arr.drop(Arr.initNonEmpty(links), leading.length)

	return [
		...fullTrail(leading),
		TrailPiece.Ellipsis({ links: hidden }),
		TrailPiece.Link({ link: last }),
	]
}

const crumbClass = cn("transition-colors hover:text-foreground")

/** The way back up from the page, whose own name comes last. */
export const Breadcrumbs = <M>(
	h: Html.H<M>,
	{ links, class: className }: Styled & { readonly links: ReadonlyArray<Crumb> },
) => {
	const trail = (pieces: ReadonlyArray<TrailPiece>, className?: string) =>
		BreadcrumbList(h, { class: className }).children(
			BreadcrumbItem(h).children(
				h.a.class(crumbClass).attrs({ href: "/", "data-press-nav": "" }).children("Home"),
			),
			...Arr.flatMap(pieces, (piece, index) => [
				BreadcrumbSeparator(h),
				BreadcrumbItem(h).children(
					TrailPiece.$match(piece, {
						Link: ({ link }) => {
							const isCurrent = index === pieces.length - 1

							return h.a
								.class(cn(crumbClass, { "text-primary": isCurrent }))
								.attrs({
									href: link.href,
									"aria-current": isCurrent ? "page" : undefined,
									"data-press-nav": "",
								})
								.children(link.title)
						},
						Ellipsis: ({ links }) =>
							LinkMenu(h, {
								links,
								trigger: h.button
									.class(cn("flex items-center gap-1"))
									.children(
										BreadcrumbEllipsis(h, { class: cn("size-4") }),
										h.span.class(cn("sr-only")).children("Toggle menu"),
									),
							}),
					}),
				),
			]),
		)

	// Both trails are in the server HTML and CSS picks one, so nothing moves on hydration.
	return Breadcrumb(h, { class: cn("mr-auto", className) }).children(
		links.length >= 3 && trail(collapsedTrail(links), "sm:hidden"),
		trail(fullTrail(links), links.length >= 3 ? "hidden sm:flex" : undefined),
	)
}
