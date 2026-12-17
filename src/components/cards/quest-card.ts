import type { MapEntry } from "@/data/maps"
import type { SideQuest } from "@/data/side-quests"
import type { CardLoading } from "@/types/preview-card"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Option } from "effect"
import { Clock } from "lucide"
import { ListingCard } from "@/components/cards/listing-card"
import { ScrollingDescription } from "@/components/cards/scrolling-description"
import { FeaturedImage } from "@/components/featured-image"
import { Icon } from "@/components/icons/icon"
import { DifficultyMeter } from "@/components/meter"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { AppRoute } from "@/routes"
import { formatEstimatedTimeMidpoint } from "@/utils/time-range"

const questImage = <M>(
	h: Html.H<M>,
	{ image, alt, loading, fetchPriority }: CardLoading & Pick<MapEntry, "image"> & { alt: string },
) =>
	FeaturedImage(h, {
		image,
		alt,
		width: 272,
		height: 176,
		sizes: "384px",
		loading,
		fetchPriority,
		class: cn("h-44 rounded-md object-cover"),
	})

const inProgress = <M>(h: Html.H<M>) => h.span.class(cn("shrink-0")).children("Guide in progress")

export const MainQuestCard = <M>(
	h: Html.H<M>,
	{ quest, ...loading }: CardLoading & { readonly quest: MapEntry },
) => {
	const game = getGameByKey(quest.game).pipe(Option.getOrThrow)
	const { difficulty, estimatedTimeMins } = quest

	return ListingCard(h, {
		href: AppRoute.MainQuest.href({ params: { gameId: game.id, mapId: quest.id } }),
		state: quest.state,
		game: game.title,
		image: quest.image,
		media: questImage(h, { image: quest.image, alt: `${quest.title} map image`, ...loading }),
		title: CardTitle(h, { class: cn("text-xl text-balance") }).children(quest.title),
		body: CardDescription(h, { class: cn("text-foreground/85") }).children(
			ScrollingDescription(h, quest.description),
		),
		footer: Option.contains(quest.state, "Coming Soon")
			? [inProgress(h)]
			: Option.isNone(difficulty) && Option.isNone(estimatedTimeMins)
				? []
				: [
						Option.match(difficulty, {
							onNone: () => h.span(),
							onSome: difficulty => DifficultyMeter(h, { difficulty }),
						}),
						Option.isSome(estimatedTimeMins) &&
							h.span
								.class(cn("inline-flex items-center gap-1.5 font-medium tabular-nums"))
								.children(
									Icon(h, Clock, cn("size-3.5")),
									formatEstimatedTimeMidpoint(estimatedTimeMins.value),
								),
					],
	})
}

export const SideQuestCard = <M>(
	h: Html.H<M>,
	{ quest, ...loading }: CardLoading & { readonly quest: SideQuest },
) => {
	const map = getMapByKey(quest.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)

	// A side quest keeps its map while its guide is written; a main quest's map is its title.
	const mapLabel = h.span
		.class(cn("min-w-0 truncate font-medium text-map-label"))
		.children(map.title)

	return ListingCard(h, {
		href: AppRoute.SideQuest.href({
			params: { gameId: game.id, mapId: map.id, questId: quest.id },
		}),
		state: quest.state,
		game: game.title,
		image: map.image,
		media: questImage(h, { image: map.image, alt: `${quest.title} preview image`, ...loading }),
		title: CardTitle(h, { class: cn("text-xl text-balance") }).children(quest.title),
		body: CardDescription(h, { class: cn("text-foreground/85") }).children(
			ScrollingDescription(h, quest.description),
		),
		footer: Option.contains(quest.state, "Coming Soon") ? [mapLabel, inProgress(h)] : [mapLabel],
	})
}
