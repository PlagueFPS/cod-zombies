import type { Relic } from "@/data/relics"
import type { CardLoading } from "@/types/preview-card"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Option } from "effect"
import { Clock } from "lucide"
import { ListingCard } from "@/components/cards/listing-card"
import { ScrollingDescription } from "@/components/cards/scrolling-description"
import { FeaturedImage } from "@/components/featured-image"
import { Icon } from "@/components/icons/icon"
import { RelicTypeLabel } from "@/components/meter"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { AppRoute } from "@/routes"
import { formatEstimatedTimeMidpoint } from "@/utils/time-range"

export const RelicCard = <M>(
	h: Html.H<M>,
	{ relic, loading, fetchPriority }: CardLoading & { readonly relic: Relic },
) => {
	// SAFETY: we know both these keys exist since they are directly derived from the
	// source data.
	const map = getMapByKey(relic.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)
	const isComingSoon = Option.contains(relic.state, "Coming Soon")

	return ListingCard(h, {
		href: AppRoute.Relic.href({ params: { gameId: game.id, relicId: relic.id } }),
		state: relic.state,
		game: game.title,
		image: relic.image,
		media: h.div
			.class(
				cn(
					"flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-muted/50",
				),
			)
			.children(
				FeaturedImage(h, {
					image: relic.image,
					alt: relic.title,
					width: 272,
					height: 272,
					loading,
					fetchPriority,
					sizes: "272px",
					class: cn(
						"size-36 object-contain transition-[scale,opacity] duration-200 ease-out motion-safe:pointer-fine:group-hover:scale-105",
					),
				}),
			),
		title: CardTitle(h, { class: cn("text-xl leading-snug") }).children(relic.title),
		body: CardDescription(h, { class: cn("text-foreground/85") }).children(
			ScrollingDescription(h, relic.description),
		),
		footer: isComingSoon
			? [
					h.span.class(cn("min-w-0 truncate font-medium text-map-label")).children(map.title),
					h.span.class(cn("shrink-0")).children("Guide in progress"),
				]
			: [
					RelicTypeLabel(h, { type: relic.type }),
					h.span.class(cn("min-w-0 truncate font-medium text-map-label")).children(map.title),
					h.span
						.class(cn("inline-flex shrink-0 items-center gap-1.5 font-medium tabular-nums"))
						.children(
							Icon(h, Clock, cn("size-3.5")),
							formatEstimatedTimeMidpoint(relic.estimatedTimeMins),
						),
				],
	})
}
