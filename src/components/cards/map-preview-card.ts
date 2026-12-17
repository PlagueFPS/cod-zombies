import type { InteractiveMap, InteractiveMapSummary } from "@/data/interactive-map"
import type { CardLoading } from "@/types/preview-card"
import type { Slot } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Option } from "effect"
import { ArrowRight, Layers, MapPin } from "lucide"
import { ListingCard } from "@/components/cards/listing-card"
import { FeaturedImage } from "@/components/featured-image"
import { Icon } from "@/components/icons/icon"
import { markerSwatchColor } from "@/components/marker-category"
import { getGameByKey } from "@/data/games"
import { AppRoute } from "@/routes"
import { capitalize } from "@/utils/format"

interface MapPreviewCardOptions extends CardLoading {
	readonly map: InteractiveMap
	/** The title's heading level, one under the heading above the card. */
	readonly level: 2 | 3
	/** Layer and marker counts. None for a Coming Soon map, whose contents are not final. */
	readonly summary: Option.Option<InteractiveMapSummary>
}

const CategoryBreakdown = <M>(h: Html.H<M>, { categories }: InteractiveMapSummary) =>
	h.div.class(cn("flex flex-col gap-2")).children(
		h.div
			.class(cn("flex h-1.5 gap-0.5 overflow-hidden rounded-full"))
			.attr("aria-hidden", "true")
			.children(
				...Arr.map(categories, ({ category, count }) =>
					h.span
						.key(category)
						.class(markerSwatchColor[category])
						.style({ flexGrow: String(count) }),
				),
			),
		h.ul
			.class(cn("flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"))
			.attr("aria-label", "Markers by category")
			.children(
				...Arr.map(categories, ({ category, count }) =>
					h.li
						.key(category)
						.class(cn("inline-flex items-center gap-1.5 tabular-nums"))
						.children(
							h.span
								.class(cn("size-1.5 rounded-[2px]", markerSwatchColor[category]))
								.attr("aria-hidden", "true"),
							capitalize(category),
							" ",
							h.span.class(cn("text-foreground/80")).children(String(count)),
						),
				),
			),
	)

/** Stands in for the category bar while a map's markers are unknown: a striped "in progress" bar. */
const PendingBreakdown = <M>(h: Html.H<M>) =>
	h.div
		.class(cn("flex flex-col gap-2"))
		.children(
			h.div
				.class(
					cn(
						"h-1.5 rounded-full bg-[repeating-linear-gradient(-45deg,color-mix(in_oklab,var(--color-foreground)_22%,transparent)_0_4px,transparent_4px_8px)] ring-1 ring-foreground/10 ring-inset",
					),
				)
				.attr("aria-hidden", "true"),
			h.span.class(cn("text-xs text-muted-foreground")).children("Markers revealed at launch"),
		)

export const MapPreviewCard = <M>(
	h: Html.H<M>,
	{ map, level, summary, loading }: MapPreviewCardOptions,
) => {
	// SAFETY: map.game is guaranteed to be a valid game key
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)
	const isComingSoon = Option.contains(map.state, "Coming Soon")

	const renderBody = (): Slot<M> => {
		if (isComingSoon) return PendingBreakdown(h)

		return Option.match(summary, {
			onNone: () => null,
			onSome: summary => CategoryBreakdown(h, summary),
		})
	}

	const renderFooter = (): ReadonlyArray<Slot<M>> => {
		if (isComingSoon) return [h.span("Map in progress")]

		return [
			Option.match(summary, {
				onNone: () => h.span(),
				onSome: ({ layers, markers }) =>
					h.span
						.class(cn("inline-flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums"))
						.children(
							h.span
								.class(cn("inline-flex items-center gap-1.5 whitespace-nowrap"))
								.children(
									Icon(h, Layers, cn("size-3.5")),
									String(layers),
									" ",
									layers === 1 ? "layer" : "layers",
								),
							h.span
								.class(cn("inline-flex items-center gap-1.5 whitespace-nowrap"))
								.children(Icon(h, MapPin, cn("size-3.5")), `${markers} markers`),
						),
			}),
			h.span
				.class(
					cn(
						"inline-flex shrink-0 items-center gap-1 font-medium whitespace-nowrap text-brand-700 dark:text-brand-500",
					),
				)
				.children(
					"Open map",
					Icon(
						h,
						ArrowRight,
						cn(
							"size-3.5 transition-transform duration-200 ease-out motion-safe:group-focus-visible:translate-x-0.5 motion-reduce:transition-none motion-safe:pointer-fine:group-hover:translate-x-0.5",
						),
					),
				),
		]
	}

	return ListingCard(h, {
		href: AppRoute.Map.href({ params: { mapId: map.id } }),
		state: map.state,
		game: game.title,
		image: map.image,
		media: FeaturedImage(h, {
			image: map.image,
			alt: `${map.title} interactive map`,
			sizes: "420px",
			width: 418,
			height: 300,
			loading,
			class: cn("aspect-[418/240] rounded-md object-cover"),
		}),
		title: (level === 2 ? h.h2 : h.h3)
			.class(cn("text-xl leading-snug font-medium"))
			.children(map.title, " Map"),
		body: renderBody(),
		footer: renderFooter(),
	})
}
