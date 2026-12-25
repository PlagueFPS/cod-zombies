import type { MapEntry } from "@/data/maps"
import type { Relic } from "@/data/relics"
import type { SideQuest } from "@/data/side-quests"
import type { ContentState } from "@/types/data"
import { Array as Arr, Option, Record as Rec, String as Str } from "effect"
import { getInteractiveMaps } from "@/data/interactive-map"
import { files } from "@/data/last-modified.json" with { type: "json" }
import { getMapByKey, getMapsWithMainQuest } from "@/data/maps"
import { getRelics } from "@/data/relics"
import { getSideQuests } from "@/data/side-quests"
import { getZombies } from "@/data/zombies"
import { AppRoute } from "@/routes"
import { isComingSoon } from "@/utils/content-state"
import { nowMillis } from "@/utils/system-time"

export interface Entry {
	readonly path: string
	/** When the page last changed, in milliseconds. */
	readonly lastModified: number
}

const published = <T extends { readonly state: Option.Option<ContentState> }>(
	items: ReadonlyArray<T>,
) => Arr.filter(items, ({ state }) => !isComingSoon(state))

/** When a guide last changed. One that isn't committed yet has no date, so it was changed just now. */
const modifiedAt = (content: string) =>
	Rec.get<string, { readonly lastModified: number }>(
		files,
		Str.replace("content/", "")(content),
	).pipe(Option.match({ onNone: nowMillis, onSome: ({ lastModified }) => lastModified }))

const mapOf = ({ map }: Relic | SideQuest) => getMapByKey(map).pipe(Option.getOrThrow)

const mainQuestEntry = (map: MapEntry): Entry => ({
	path: AppRoute.MainQuest.href({ params: { gameId: map.game, mapId: map.id } }),
	lastModified: map.mainQuest.pipe(Option.getOrThrow, modifiedAt),
})

const sideQuestEntry = (quest: SideQuest): Entry => {
	const map = mapOf(quest)

	return {
		path: AppRoute.SideQuest.href({
			params: { gameId: map.game, mapId: map.id, questId: quest.id },
		}),
		lastModified: modifiedAt(quest.content),
	}
}

const relicEntry = (relic: Relic): Entry => ({
	path: AppRoute.Relic.href({ params: { gameId: mapOf(relic).game, relicId: relic.id } }),
	lastModified: modifiedAt(relic.content),
})

/** Every published guide and map, by listing. */
export const guidePages = () => ({
	mainQuests: Arr.map(published(getMapsWithMainQuest()), mainQuestEntry),
	sideQuests: Arr.map(published(getSideQuests()), sideQuestEntry),
	relics: Arr.map(published(getRelics()), relicEntry),
	zombies: Arr.map(published(getZombies()), (zombie): Entry => ({
		path: AppRoute.Zombie.href({ params: { zombieId: zombie.id } }),
		lastModified: modifiedAt(zombie.combatStrategy),
	})),
	maps: Arr.map(published(getInteractiveMaps()), ({ id }) =>
		AppRoute.Map.href({ params: { mapId: id } }),
	),
})
