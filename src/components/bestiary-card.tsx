import type { Zombie } from "@/data/zombies"
import type { PreviewCard } from "@/types/preview-card"
import { cn } from "cn"
import { Array as Arr, Option, Predicate } from "effect"
import { AsteriskIcon } from "lucide-react"
import { FeaturedImage } from "@/components/featured-image"
import IconImage from "@/components/icon-image"
import { ListingCard } from "@/components/listing-card"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
import { ScrollingDescription } from "@/components/scrolling-description"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { getAmmoModByKey } from "@/data/ammo-mods"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { getZombieCardWeaknesses } from "@/data/zombies"

interface IBestiaryCard extends PreviewCard {
	zombie: Omit<Zombie, "combatStrategy">
	/** The listing's game filter: the card shows the weaknesses from those games when the zombie is in one. */
	games?: readonly string[] | undefined
}

/** Icons past this many collapse into "+N". */
const MAX_WEAKNESS_ICONS = 3

/**
 * Elemental weaknesses as their ammo mod icons, named in a tooltip and for screen readers.
 * An asterisk marks a zombie whose weaknesses are different in its other games.
 */
function WeaknessIcons({ zombie, games }: Pick<IBestiaryCard, "zombie" | "games">) {
	const { game, weaknesses, varies } = getZombieCardWeaknesses(zombie, games)

	const mods = Arr.getSomes(
		Arr.map(weaknesses, key => getAmmoModByKey(key, Option.getOrUndefined(game))),
	)

	if (!Arr.isArrayNonEmpty(mods)) return null

	const shown = Arr.take(mods, MAX_WEAKNESS_ICONS)

	const gameTitle = game.pipe(
		Option.flatMap(key => getGameByKey(key)),
		Option.map(g => g.title),
		Option.getOrElse(() => ""),
	)

	const label = `Weak to ${Arr.join(
		Arr.map(mods, mod => mod.title),
		", ",
	)}${varies ? ` in ${gameTitle}; different in other games` : ""}`

	return (
		<span className="inline-flex shrink-0 items-center gap-1" title={label}>
			<span className="sr-only">{label}</span>
			{Arr.map(shown, mod => (
				<IconImage
					key={mod.id}
					featuredImage={mod.image}
					alt=""
					width={32}
					height={32}
					sizes="18px"
					className="size-4.5"
				/>
			))}
			{mods.length > shown.length && (
				<span aria-hidden className="font-medium tabular-nums">
					+{mods.length - shown.length}
				</span>
			)}
			{varies && (
				<AsteriskIcon
					aria-hidden
					strokeWidth={3}
					className="-mr-0.5 size-3 self-start text-foreground/80"
				/>
			)}
		</span>
	)
}

/**
 * Where a zombie first appeared: its oldest game and that game's first map in its list.
 * The listing card's game line, a detail page's game · map line, and the previous / next cards show only this;
 * a detail page lists every other game under Appearances.
 */
export function zombieFirstAppearance(zombie: Pick<Zombie, "games" | "maps">) {
	const game = Arr.head(zombie.games).pipe(Option.flatMap(key => getGameByKey(key)))
	const maps = Arr.getSomes(Arr.map(zombie.maps, key => getMapByKey(key)))

	const map = Option.match(game, {
		onNone: () => Arr.head(maps),
		onSome: g =>
			Arr.findFirst(maps, m => m.game === g.id).pipe(Option.orElse(() => Arr.head(maps))),
	})

	return { game, map }
}

export function BestiaryCard({ zombie, games, priority, fetchPriority }: IBestiaryCard) {
	const firstAppearance = zombieFirstAppearance(zombie)
	const isComingSoon = Option.contains(zombie.state, "Coming Soon")

	return (
		<ListingCard
			to="/bestiary/$zombieId"
			params={{ zombieId: zombie.id }}
			aria-label={`View details for ${zombie.title}`}
			state={zombie.state}
			game={Option.match(firstAppearance.game, { onNone: () => "", onSome: game => game.title })}
			map={Option.getOrUndefined(Option.map(firstAppearance.map, map => map.title))}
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
						<span className="flex min-w-0 items-center gap-3">
							<ZombieTypeMeter type={zombie.type} />
							<SpeedMeter speed={zombie.speed} />
						</span>
						<WeaknessIcons zombie={zombie} games={games} />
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
