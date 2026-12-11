import type { InteractiveMapSummary } from "@/data/interactive-map"
import { Array as Arr, Option } from "effect"
import { BestiaryCard } from "@/components/bestiary-card"
import { MapPreviewCard } from "@/components/map-preview-card"
import { QuestPreviewCard } from "@/components/quest-preview-card"
import { RelicCard } from "@/components/relic-card"
import {
	decodeInteractiveMap,
	decodeQuest,
	decodeRelic,
	decodeZombie,
	isMapQuest,
	type EncodedInteractiveMap,
	type EncodedMapEntry,
	type EncodedRelic,
	type EncodedSideQuest,
	type EncodedZombie,
} from "@/utils/rsc-wire"

interface HomeQuestPreviewGridProps {
	quests: EncodedMapEntry[] | EncodedSideQuest[]
}

export function HomeQuestPreviewGrid({ quests }: HomeQuestPreviewGridProps) {
	return (
		<div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Arr.map(quests, (quest, index) => (
				<QuestPreviewCard
					key={quest.id}
					quest={decodeQuest(quest)}
					/* React 19 SSR auto-preloads every `loading="eager"` image ahead of CSS.
					 * Only the first above-the-fold card should compete on the critical path. */
					priority={index === 0 && isMapQuest(quest)}
					fetchPriority={index === 0 && isMapQuest(quest) ? "high" : undefined}
				/>
			))}
		</div>
	)
}

interface HomeRelicsPreviewGridProps {
	relics: EncodedRelic[]
}

export function HomeRelicsPreviewGrid({ relics }: HomeRelicsPreviewGridProps) {
	return (
		<div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Arr.map(relics, relic => (
				<RelicCard key={relic.id} relic={decodeRelic(relic)} />
			))}
		</div>
	)
}

interface HomeBestiaryPreviewGridProps {
	zombies: EncodedZombie[]
}

export function HomeBestiaryPreviewGrid({ zombies }: HomeBestiaryPreviewGridProps) {
	return (
		<div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Arr.map(zombies, zombie => (
				<BestiaryCard key={zombie.id} zombie={decodeZombie(zombie)} />
			))}
		</div>
	)
}

interface HomeMapsPreviewGridProps {
	maps: EncodedInteractiveMap[]
	summaries: Record<string, InteractiveMapSummary>
}

export function HomeMapsPreviewGrid({ maps, summaries }: HomeMapsPreviewGridProps) {
	return (
		<div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{Arr.map(maps, map => (
				<MapPreviewCard
					key={map.id}
					map={decodeInteractiveMap(map)}
					summary={Option.fromNullishOr(summaries[map.id])}
				/>
			))}
		</div>
	)
}
