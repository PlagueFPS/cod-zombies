import type { Zombie } from "@/data/zombies"
import type { PreviewCard } from "@/types/preview-card"
import { cn } from "cn"
import { Array as Arr, Option, Predicate } from "effect"
import { TypeBadge } from "@/components/custom-badges"
import { FeaturedImage } from "@/components/featured-image"
import { PreviewCardFrame } from "@/components/preview-card-frame"
import { ScrollingDescription } from "@/components/scrolling-description"
import { Badge } from "@/components/ui/badge"
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getMapByKey } from "@/data/maps"

interface IBestiaryCard extends PreviewCard {
	zombie: Omit<Zombie, "combatStrategy">
}

export function BestiaryCard({ zombie, priority, fetchPriority }: IBestiaryCard) {
	const alt = `${zombie.title} Image`

	const map = Arr.head(zombie.maps).pipe(
		Option.flatMap(map => getMapByKey(map)),
		// SAFETY: zombie.maps is guaranteed to have at least one map
		Option.getOrThrow,
	)

	return (
		<PreviewCardFrame
			to="/bestiary/$zombieId"
			params={{ zombieId: zombie.id }}
			aria-label={`View details for ${zombie.title}`}
			state={zombie.state}
			badges={
				<>
					<TypeBadge type={zombie.type} />
					<Badge tone="map">{map.title}</Badge>
				</>
			}
			image={zombie.image}
			glowClassName="scale-150"
			className="max-h-113"
		>
			<CardHeader className="flex flex-col gap-2">
				<div className="relative size-full overflow-hidden">
					<FeaturedImage
						featuredImage={zombie.image}
						alt={alt}
						width={272}
						height={176}
						loading={
							Predicate.isNotNullish(priority) && Predicate.isTruthy(priority) ? "eager" : "lazy"
						}
						fetchPriority={fetchPriority}
						sizes="272px"
						className={cn("h-44 rounded-md object-cover object-top", {
							"object-center":
								zombie.id === "dread-skull" || zombie.id === "veytharion" || zombie.id === "nathan",
						})}
					/>
				</div>
				<CardTitle className="text-xl group-hover:text-primary-gradient group-focus-visible:text-primary-gradient">
					{zombie.title}
				</CardTitle>
				<CardDescription className="shrink-0 text-foreground/85">
					<ScrollingDescription>{zombie.description}</ScrollingDescription>
				</CardDescription>
			</CardHeader>
		</PreviewCardFrame>
	)
}
