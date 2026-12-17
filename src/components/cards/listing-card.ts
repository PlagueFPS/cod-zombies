import type { ContentState } from "@/types/data"
import type { Styled } from "@/types/ui"
import type { Slot } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Option } from "effect"
import { CardImageGlow } from "@/components/cards/card-image-glow"
import { StatusTag } from "@/components/custom-badges"
import { Dot } from "@/components/guide-eyebrow"
import { Card, CardHeader } from "@/components/ui/card"

interface ListingCardOptions<M> extends Styled {
	readonly href: string
	readonly state: Option.Option<ContentState>
	readonly game: string
	readonly map?: string | undefined
	/** Image path for the dark-mode glow behind the card. */
	readonly image: string
	readonly media: Slot<M>
	readonly title: Slot<M>
	readonly body: Slot<M>
	/** The strip under a divider at the bottom of the card. Empty leaves it out. */
	readonly footer: ReadonlyArray<Slot<M>>
}

/** The link has no `aria-label`, so screen readers hear the whole card and not only its title. */
export const ListingCard = <M>(
	h: Html.H<M>,
	{
		href,
		state,
		game,
		map,
		image,
		media,
		title,
		body,
		footer,
		class: className,
	}: ListingCardOptions<M>,
) => {
	// A Coming Soon card isn't a link yet: it leaves the tab order and ignores the pointer. Without an
	// `href`, nothing can crawl the page that isn't there.
	const disabled = Option.contains(state, "Coming Soon")
	const dim = disabled ? "opacity-75 dark:opacity-50" : undefined

	return h.article.class(cn("h-full", className, { "pointer-events-none": disabled })).children(
		h.a
			.class(cn("group block h-full outline-none"))
			.attrs(
				disabled
					? { role: "link", "aria-disabled": "true", tabindex: "-1" }
					: { href, "data-press-nav": "" },
			)
			.children(
				Card(h, {
					class: cn(
						"relative h-full cursor-pointer overflow-hidden shadow-xl transition-transform duration-200 ease-out group-hover:outline-2 group-hover:outline-primary group-focus-visible:outline-2 group-focus-visible:outline-primary motion-reduce:transition-none dark:shadow-none pointer-coarse:group-active:scale-[0.98] motion-safe:pointer-fine:group-hover:-translate-y-1",
						{ "pb-0": footer.length > 0 },
					),
				}).children(
					CardImageGlow(h, { src: image, class: cn("scale-150", dim) }),
					CardHeader(h, { class: cn("flex flex-col gap-3") }).children(
						h.div.class(cn("w-full", dim)).children(media),
						h.div
							.class(cn("flex w-full flex-col gap-1"))
							.children(
								h.div
									.class(cn("flex min-h-5 w-full min-w-0 items-center gap-2 text-xs font-medium"))
									.children(
										h.span
											.class(cn("shrink-0 text-brand-700 dark:text-brand-500", dim))
											.children(game),
										map !== undefined && Dot(h, { class: cn("mx-0.5", dim) }),
										map !== undefined &&
											h.span.class(cn("min-w-0 truncate text-map-label", dim)).children(map),
										Option.isSome(state) &&
											StatusTag(h, { state: state.value, class: cn("ml-auto shrink-0") }),
									),
								h.div.class(cn(dim)).children(title),
							),
						h.div.class(cn("w-full shrink-0", dim)).children(body),
					),
					footer.length > 0 &&
						h.div
							.class(
								cn(
									"relative z-20 mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-foreground/10 px-4 py-3 text-xs text-muted-foreground",
									dim,
								),
							)
							.children(...footer),
				),
			),
	)
}
