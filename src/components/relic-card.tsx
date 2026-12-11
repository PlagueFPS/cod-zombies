import type { Relic } from "@/data/relics"
import type { PreviewCard } from "@/types/preview-card"
import { Option, Predicate } from "effect"
import { ClockIcon } from "lucide-react"
import { FeaturedImage } from "@/components/featured-image"
import { ListingCard } from "@/components/listing-card"
import { RelicTypeLabel } from "@/components/meter"
import { ScrollingDescription } from "@/components/scrolling-description"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { formatEstimatedTimeMidpoint } from "@/utils/shared-functions"

interface RelicCardProps extends PreviewCard {
	relic: Omit<Relic, "content">
}

export function RelicCard({ relic, priority, fetchPriority }: RelicCardProps) {
	// SAFETY: we know both these keys exist since they are directly derived from the
	// source data.
	const map = getMapByKey(relic.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)
	const isComingSoon = Option.contains(relic.state, "Coming Soon")

	return (
		<ListingCard
			to="/relics/$gameId/$relicId"
			params={{ gameId: game.id, relicId: relic.id }}
			state={relic.state}
			game={game.title}
			image={relic.image}
			media={
				<div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-md bg-muted/50">
					<FeaturedImage
						featuredImage={relic.image}
						alt={relic.title}
						width={272}
						height={272}
						loading={
							Predicate.isNotNullish(priority) && Predicate.isTruthy(priority) ? "eager" : "lazy"
						}
						fetchPriority={fetchPriority}
						sizes="272px"
						className="size-36 object-contain transition-transform duration-200 ease-out motion-safe:pointer-fine:group-hover:scale-105"
					/>
				</div>
			}
			title={<CardTitle className="text-xl leading-snug">{relic.title}</CardTitle>}
			footer={
				isComingSoon ? (
					<>
						<span className="min-w-0 truncate font-medium text-map-label">{map.title}</span>
						<span className="shrink-0">Guide in progress</span>
					</>
				) : (
					<>
						<RelicTypeLabel type={relic.type} />
						<span className="min-w-0 truncate font-medium text-map-label">{map.title}</span>
						<span className="inline-flex shrink-0 items-center gap-1.5 font-medium tabular-nums">
							<ClockIcon aria-hidden className="size-3.5" />
							{formatEstimatedTimeMidpoint(relic.estimatedTimeMins)}
						</span>
					</>
				)
			}
		>
			<CardDescription className="text-foreground/85">
				<ScrollingDescription>{relic.description}</ScrollingDescription>
			</CardDescription>
		</ListingCard>
	)
}
