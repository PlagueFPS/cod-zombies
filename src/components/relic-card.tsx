import type { Relic } from "@/data/relics"
import type { PreviewCard } from "@/types/preview-card"
import { Option, Predicate } from "effect"
import { EstimatedTimeBadge, TypeBadge } from "@/components/custom-badges"
import { FeaturedImage } from "@/components/featured-image"
import { PreviewCardFrame } from "@/components/preview-card-frame"
import { ScrollingDescription } from "@/components/scrolling-description"
import { Badge } from "@/components/ui/badge"
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"

interface RelicCardProps extends PreviewCard {
	relic: Omit<Relic, "content">
}

export function RelicCard({ relic, priority, fetchPriority }: RelicCardProps) {
	// SAFETY: we know both these keys exist since they are directly derived from the
	// source data.
	const map = getMapByKey(relic.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)

	return (
		<PreviewCardFrame
			to="/relics/$gameId/$relicId"
			params={{ gameId: game.id, relicId: relic.id }}
			aria-label={`View Guide for the ${relic.title} relic`}
			state={relic.state}
			badges={
				<>
					<TypeBadge type={relic.type} />
					<EstimatedTimeBadge timeRange={relic.estimatedTimeMins} />
					<Badge tone="map">{map.title}</Badge>
				</>
			}
			image={relic.image}
			glowClassName="scale-150 blur-3xl"
		>
			<CardHeader className="flex flex-col gap-4">
				<div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-muted/50">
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
						className="size-40 object-contain transition-transform duration-200 ease-out motion-safe:pointer-fine:group-hover:scale-105"
					/>
				</div>
				<div className="space-y-3">
					<CardTitle className="text-xl leading-tight">{relic.title}</CardTitle>
					<Separator className="opacity-50" />
					<CardDescription className="leading-relaxed text-foreground/85">
						<ScrollingDescription>{relic.description}</ScrollingDescription>
					</CardDescription>
				</div>
			</CardHeader>
		</PreviewCardFrame>
	)
}
