import type { ContentState } from "@/types/data"
import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { Slot } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Match, Option } from "effect"
import { ChevronLeft, ChevronRight } from "lucide"
import { CardImageGlow } from "@/components/cards/card-image-glow"
import { ScrollingDescription } from "@/components/cards/scrolling-description"
import { StatusTag } from "@/components/custom-badges"
import { FeaturedImage } from "@/components/featured-image"
import { Icon } from "@/components/icons/icon"

export interface PrevOrNextCardOptions<M> {
	readonly href: string
	readonly title: string
	readonly description: string
	readonly image: ImagePaths
	/** Where crops of the image are anchored. */
	readonly imagePosition?: "top" | "center"
	readonly imageAlt: string
	readonly state: Option.Option<ContentState>
	readonly game: string
	readonly map?: string | undefined
	/** Facts opposite the link in the footer, such as a difficulty meter. */
	readonly facts?: ReadonlyArray<Slot<M>>
	/** "Map" reads "Previous Map" / "Next Map". */
	readonly noun: string
	readonly direction: "previous" | "next"
	/**
	 * `strip` puts the image across the top, for wide screenshots. `tile` makes it small, for item art a
	 * strip would crop. `portrait` runs it down the outer edge, for character art whose face a strip would cut.
	 */
	readonly variant?: "strip" | "tile" | "portrait"
}

export const PrevOrNextCard = <M>(
	h: Html.H<M>,
	{
		href,
		title,
		description,
		image,
		imagePosition = "top",
		imageAlt,
		state,
		game,
		map,
		facts = [],
		noun,
		direction,
		variant = "strip",
	}: PrevOrNextCardOptions<M>,
) => {
	const isPrevious = direction === "previous"
	const isComingSoon = Option.contains(state, "Coming Soon")
	const dim = isComingSoon ? "opacity-75 dark:opacity-50" : undefined
	const crop = imagePosition === "center" ? "object-center" : "object-top"

	const text = [
		// Game and map wrap like a sentence instead of truncating, so neither is cut off on a phone.
		// The dot sits on the game's line, and the tag stays at the top right.
		h.div.class(cn("flex min-h-5 w-full items-start gap-2 text-xs leading-5 font-medium")).children(
			h.p.class(cn("min-w-0 flex-1", dim)).children(
				h.span.class(cn("text-brand-700 dark:text-brand-500")).children(game),
				map !== undefined && [
					// A text dot after a no-break space, so it stays at the end of the game's line.
					h.span.class(cn("mx-0.5 text-foreground/35")).attr("aria-hidden", "true").children(" •"),
					" ",
					h.span.class(cn("text-map-label")).children(map),
				],
			),
			state.pipe(
				Option.map(state => StatusTag(h, { state, class: cn("ml-auto shrink-0") })),
				Option.getOrNull,
			),
		),
		h.h3
			.class(
				cn(
					"font-semibold tracking-tight",
					variant === "strip" ? "text-xl" : "truncate text-lg",
					dim,
				),
			)
			.children(title),
		h.div
			.class(cn("text-sm text-muted-foreground", dim))
			.children(ScrollingDescription(h, description, { lines: variant === "tile" ? 2 : 3 })),
	]

	const media = Match.value(variant).pipe(
		Match.when("strip", () => [
			CardImageGlow(h, { src: image, class: cn("opacity-20", dim) }),
			h.div
				.class(cn("relative z-20 h-24 w-full overflow-hidden border-b border-foreground/10", dim))
				.children(
					FeaturedImage(h, {
						image,
						alt: imageAlt,
						width: 576,
						height: 96,
						sizes: "(max-width: 640px) 100vw, 576px",
						class: cn("aspect-auto size-full object-cover", crop),
					}),
				),
			h.div.class(cn("relative z-20 flex flex-1 flex-col gap-2 p-5")).children(text),
		]),
		Match.when("portrait", () => [
			h.div.class(cn("relative z-20 flex flex-1", !isPrevious && "flex-row-reverse")).children(
				h.div
					.class(
						cn(
							"relative w-28 shrink-0 overflow-hidden border-foreground/10 sm:w-32",
							isPrevious ? "border-r" : "border-l",
							dim,
						),
					)
					.children(
						FeaturedImage(h, {
							image,
							alt: imageAlt,
							width: 256,
							height: 256,
							sizes: "128px",
							figureClass: cn("absolute inset-0"),
							class: cn("aspect-auto size-full object-cover", crop),
						}),
					),
				h.div.class(cn("flex min-w-0 flex-1 flex-col gap-2 p-4")).children(text),
			),
		]),
		Match.when("tile", () => [
			h.div
				.class(
					cn("relative z-20 flex flex-1 items-center gap-4 p-4", !isPrevious && "flex-row-reverse"),
				)
				.children(
					h.div
						.class(
							cn("flex size-20 shrink-0 items-center justify-center rounded-lg bg-muted/50", dim),
						)
						.children(
							FeaturedImage(h, {
								image,
								alt: imageAlt,
								width: 272,
								height: 272,
								sizes: "80px",
								class: cn(
									"size-16 object-contain transition-[scale,opacity] duration-200 ease-out motion-safe:pointer-fine:group-hover:scale-105",
								),
							}),
						),
					h.div.class(cn("flex min-w-0 flex-1 flex-col gap-1.5")).children(text),
				),
		]),
		Match.exhaustive,
	)

	return h.a
		.class(
			cn(
				"group relative isolate flex w-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-transform duration-200 ease-out hover:outline-2 hover:outline-primary focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none dark:shadow-none pointer-coarse:active:scale-[0.98] motion-safe:pointer-fine:hover:-translate-y-1",
				variant === "strip" ? "max-w-xl" : "max-w-md",
				isComingSoon && "pointer-events-none",
			),
		)
		.attrs(
			isComingSoon ? { role: "link", "aria-disabled": "true" } : { href, "data-press-nav": "" },
		)
		.children(
			...media,
			h.div
				.class(
					cn(
						"relative z-20 flex min-h-11 items-center justify-between gap-3 border-t border-foreground/10 py-3 text-xs text-muted-foreground",
						// Lines up with the body's padding.
						variant === "strip" ? "px-5" : "px-4",
						!isPrevious && "flex-row-reverse",
						dim,
					),
				)
				.children(
					h.span
						.class(
							cn(
								"inline-flex items-center gap-0.5 text-sm font-medium whitespace-nowrap text-foreground transition-colors group-hover:text-primary group-focus-visible:text-primary",
							),
						)
						.children(
							isPrevious && Icon(h, ChevronLeft, cn("size-4")),
							`${isPrevious ? "Previous" : "Next"} ${noun}`,
							!isPrevious && Icon(h, ChevronRight, cn("size-4")),
						),
					facts.length > 0 &&
						h.span.class(cn("flex min-w-0 items-center gap-2.5 sm:gap-3")).children(...facts),
				),
		)
}
