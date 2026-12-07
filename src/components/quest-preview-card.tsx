import type { SideQuest } from "@/data/side-quests"
import type { PreviewCard } from "@/types/preview-card"
import { Match, Option, Predicate } from "effect"
import { DifficultyBadge, EstimatedTimeBadge } from "@/components/custom-badges"
import { FeaturedImage } from "@/components/featured-image"
import { PreviewCardFrame } from "@/components/preview-card-frame"
import { ScrollingDescription } from "@/components/scrolling-description"
import { Badge } from "@/components/ui/badge"
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getGameByKey } from "@/data/games"
import { getMapByKey, type MapEntry } from "@/data/maps"
import { isMapQuest, isSideQuest } from "@/utils/rsc-wire"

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

	const renderSpecificBadge = () => {
		if (isSideQuest(quest)) {
			return <Badge tone="map">{map?.title}</Badge>
		}

		return (
			<>
				{Option.isSome(quest.difficulty) && <DifficultyBadge difficulty={quest.difficulty.value} />}
				{Option.isSome(quest.estimatedTimeMins) && (
					<EstimatedTimeBadge timeRange={quest.estimatedTimeMins.value} />
				)}
			</>
		)
	}

	return (
		<PreviewCardFrame
			to={questLink.to}
			params={questLink.params}
			aria-label={`View Guide for ${title}`}
			state={quest.state}
			badges={
				<>
					{renderSpecificBadge()}
					<Badge tone="brand">{game.title}</Badge>
				</>
			}
			image={image}
			glowClassName="scale-150"
			className="max-h-110"
		>
			<CardHeader className="flex flex-col gap-2">
				<div className="relative h-full w-full overflow-hidden">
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
				</div>
				<CardTitle className="text-xl text-balance">{title}</CardTitle>
				<CardDescription className="shrink-0 text-foreground/85">
					<ScrollingDescription>{description}</ScrollingDescription>
				</CardDescription>
			</CardHeader>
		</PreviewCardFrame>
	)
}
