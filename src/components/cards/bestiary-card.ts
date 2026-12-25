import type { Zombie } from "@/data/zombies"
import type { CardLoading } from "@/types/preview-card"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Option } from "effect"
import { Asterisk } from "lucide"
import { ListingCard } from "@/components/cards/listing-card"
import { ScrollingDescription } from "@/components/cards/scrolling-description"
import { FeaturedImage } from "@/components/featured-image"
import { Icon } from "@/components/icons/icon"
import { IconImage } from "@/components/icons/icon-image"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { getAmmoModByKey } from "@/data/ammo-mods"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { getZombieCardWeaknesses } from "@/data/zombies"
import { AppRoute } from "@/routes"

interface BestiaryCardOptions extends CardLoading {
	readonly zombie: Zombie
	/** The listing's game filter: the card shows the weaknesses from those games when the zombie is in one. */
	readonly games?: readonly string[] | undefined
}

/** Icons past this many collapse into "+N". */
const MAX_WEAKNESS_ICONS = 3

/**
 * Elemental weaknesses as their ammo mod icons, named in a tooltip and for screen readers.
 * An asterisk marks a zombie whose weaknesses are different in its other games.
 */
const WeaknessIcons = <M>(
	h: Html.H<M>,
	{ zombie, games }: Pick<BestiaryCardOptions, "zombie" | "games">,
) => {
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

	return h.span
		.class(cn("inline-flex shrink-0 items-center gap-1"))
		.attr("title", label)
		.children(
			h.span.class(cn("sr-only")).children(label),
			...Arr.map(shown, mod =>
				IconImage(h, {
					image: mod.image,
					alt: "",
					width: 32,
					height: 32,
					sizes: "18px",
					class: cn("size-4.5"),
				}).key(mod.id),
			),
			mods.length > shown.length &&
				h.span
					.class(cn("font-medium tabular-nums"))
					.attr("aria-hidden", "true")
					.children(`+${mods.length - shown.length}`),
			varies &&
				Icon(h, Asterisk, cn("-mr-0.5 size-3 self-start text-foreground/80")).attr(
					"stroke-width",
					"3",
				),
		)
}

/** Where a zombie first appeared: its oldest game, and that game's first map in its list. */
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

export const BestiaryCard = <M>(
	h: Html.H<M>,
	{ zombie, games, loading, fetchPriority }: BestiaryCardOptions,
) => {
	const firstAppearance = zombieFirstAppearance(zombie)
	const isComingSoon = Option.contains(zombie.state, "Coming Soon")

	return ListingCard(h, {
		href: AppRoute.Zombie.href({ params: { zombieId: zombie.id } }),
		state: zombie.state,
		game: Option.match(firstAppearance.game, { onNone: () => "", onSome: game => game.title }),
		map: firstAppearance.map.pipe(
			Option.map(map => map.title),
			Option.getOrUndefined,
		),
		image: zombie.image,
		media: FeaturedImage(h, {
			image: zombie.image,
			alt: `${zombie.title} Image`,
			width: 272,
			height: 176,
			loading,
			fetchPriority,
			sizes: "272px",
			class: cn(
				"h-44 rounded-md object-cover",
				zombie.imagePosition === "center" ? "object-center" : "object-top",
			),
		}),
		title: CardTitle(h, { class: cn("text-xl leading-snug") }).children(zombie.title),
		body: CardDescription(h, { class: cn("text-foreground/85") }).children(
			ScrollingDescription(h, zombie.description),
		),
		footer: isComingSoon
			? [h.span("Entry in progress")]
			: [
					h.span
						.class(cn("flex min-w-0 items-center gap-3"))
						.children(
							ZombieTypeMeter(h, { type: zombie.type }),
							SpeedMeter(h, { speed: zombie.speed }),
						),
					WeaknessIcons(h, { zombie, games }),
				],
	})
}
