import type { SideQuest } from "@/data/side-quests"
import type { PreviewCard } from "@/types/preview-card"
import { Match, Option, Predicate } from "effect"
import { ClockIcon } from "lucide-react"
import { FeaturedImage } from "@/components/featured-image"
import { ListingCard } from "@/components/listing-card"
import { DifficultyMeter } from "@/components/meter"
import { ScrollingDescription } from "@/components/scrolling-description"
import { CardDescription, CardTitle } from "@/components/ui/card"
import { getGameByKey } from "@/data/games"
import { getMapByKey, type MapEntry } from "@/data/maps"
import { isMapQuest, isSideQuest } from "@/utils/rsc-wire"
import { formatEstimatedTimeMidpoint } from "@/utils/shared-functions"

interface IQuestPreviewCard extends PreviewCard {
	quest: Omit<MapEntry, "mainQuest"> | Omit<SideQuest, "content">
}

export function QuestPreviewCard({ quest, priority, fetchPriority }: IQuestPreviewCard) {
	const { title, description, alt, map, game, image, questLink } = Match.value(quest).pipe(
		Match.when(isMapQuest, quest => {
			// SAFETY: We know the game key exists since it is derived from source data
			const game = getGameByKey(quest.game).pipe(Option.getOrThrow)

			return {
				title: quest.title,
				description: quest.description,
				alt: `${quest.title} map image`,
				image: quest.image,
				map: null,
				game,
				questLink: {
					to: "/main-quests/$gameId/$mapId" as const,
					params: { gameId: game.id, mapId: quest.id },
				},
			}
		}),
		Match.orElse(quest => {
			// SAFETY: We know both these keys exist since it is derived from source data
			const map = getMapByKey(quest.map).pipe(Option.getOrThrow)
			const game = getGameByKey(map.game).pipe(Option.getOrThrow)

			return {
				title: quest.title,
				description: quest.description,
				alt: `${quest.title} preview image`,
				image: map.image,
				game,
				map,
				questLink: {
					to: "/side-quests/$gameId/$mapId/$questId" as const,
					params: { gameId: game.id, mapId: map.id, questId: quest.id },
				},
			}
		}),
	)

	const isComingSoon = Option.contains(quest.state, "Coming Soon")

	const renderFooter = () => {
		const mapLabel = (
			<span className="min-w-0 truncate font-medium text-map-label">{map?.title}</span>
		)

		const inProgress = <span className="shrink-0">Guide in progress</span>

		// A side quest keeps its map while its guide is written; a main quest's map is its title.
		if (isComingSoon)
			return isSideQuest(quest) ? (
				<>
					{mapLabel}
					{inProgress}
				</>
			) : (
				inProgress
			)

		if (isSideQuest(quest)) return mapLabel

		if (Option.isNone(quest.difficulty) && Option.isNone(quest.estimatedTimeMins)) return null

		return (
			<>
				{Option.match(quest.difficulty, {
					onNone: () => <span />,
					onSome: difficulty => <DifficultyMeter difficulty={difficulty} />,
				})}
				{Option.match(quest.estimatedTimeMins, {
					onNone: () => null,
					onSome: timeRange => (
						<span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
							<ClockIcon aria-hidden className="size-3.5" />
							{formatEstimatedTimeMidpoint(timeRange)}
						</span>
					),
				})}
			</>
		)
	}

	return (
		<ListingCard
			to={questLink.to}
			params={questLink.params}
			state={quest.state}
			game={game.title}
			image={image}
			media={
				<FeaturedImage
					featuredImage={image}
					alt={alt}
					width={272}
					height={176}
					sizes="384px"
					loading={
						Predicate.isNotNullish(priority) && Predicate.isTruthy(priority) ? "eager" : "lazy"
					}
					fetchPriority={fetchPriority}
					className="h-44 rounded-md object-cover"
				/>
			}
			title={<CardTitle className="text-xl text-balance">{title}</CardTitle>}
			footer={renderFooter()}
		>
			<CardDescription className="text-foreground/85">
				<ScrollingDescription>{description}</ScrollingDescription>
			</CardDescription>
		</ListingCard>
	)
}
