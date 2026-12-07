import type { Zombie } from "@/data/zombies"
import type { PreviewCard } from "@/types/preview-card"
import { cn } from "cn"
import { Array as Arr, Option, Predicate } from "effect"
import { FeaturedImage } from "@/components/featured-image"
import { ListingCard } from "@/components/listing-card"
import { ThreatMeter } from "@/components/meter"
import { ScrollingDescription } from "@/components/scrolling-description"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"

interface IBestiaryCard extends PreviewCard {
	zombie: Omit<Zombie, "combatStrategy">
}

/** Every game a zombie appears in, oldest first, joined for the card's game line. */
export function zombieGamesLine(zombie: Pick<Zombie, "games">) {
	return Arr.join(
		Arr.dedupe(
			Arr.getSomes(Arr.map(zombie.games, key => getGameByKey(key).pipe(Option.map(g => g.title)))),
		),
		" · ",
	)
}

export function BestiaryCard({ zombie, priority, fetchPriority }: IBestiaryCard) {
	const maps = Arr.getSomes(Arr.map(zombie.maps, key => getMapByKey(key)))
	// SAFETY: zombie.maps is guaranteed to have at least one map
	const first = Arr.head(maps).pipe(Option.getOrThrow)
	const isComingSoon = Option.contains(zombie.state, "Coming Soon")

	return (
		<ListingCard
			to="/bestiary/$zombieId"
			params={{ zombieId: zombie.id }}
			aria-label={`View details for ${zombie.title}`}
			state={zombie.state}
			game={zombieGamesLine(zombie)}
			image={zombie.image}
			media={
				<FeaturedImage
					featuredImage={zombie.image}
					alt={`${zombie.title} Image`}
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
			}
			title={<CardTitle className="text-xl leading-snug">{zombie.title}</CardTitle>}
			footer={
				isComingSoon ? (
					<span>Entry in progress</span>
				) : (
					<>
						<ThreatMeter type={zombie.type} />
						<span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
							<span className="min-w-0 truncate text-map-label">{first.title}</span>
							{maps.length > 1 && <span className="shrink-0">+{maps.length - 1}</span>}
						</span>
					</>
				)
			}
		>
			<CardDescription className="text-foreground/85">
				<ScrollingDescription>{zombie.description}</ScrollingDescription>
			</CardDescription>
		</ListingCard>
	)
}
