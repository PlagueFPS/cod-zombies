import { Array as Arr, Option } from "effect"
import { getGameByKey, getGames } from "@/data/games"
import { getInteractiveMaps } from "@/data/interactive-map"
import { getMaps } from "@/data/maps"
import { getRelics } from "@/data/relics"
import { getSideQuests } from "@/data/side-quests"
import { getZombies } from "@/data/zombies"

/** A page the search finds. `value` is its address. */
export interface SearchItem {
	readonly value: string
	readonly label: string
	readonly group: string
}

const released = <T extends { readonly state: Option.Option<string> }>(entries: ReadonlyArray<T>) =>
	Arr.filter(entries, ({ state }) => !Option.contains(state, "Coming Soon"))

/** Every page worth searching for, in the order the dialog lists them. Reads every registry, so load this module on demand. */
export const getSearchItems = (): ReadonlyArray<SearchItem> => {
	const maps = getMaps()
	const sideQuests = Arr.groupBy(released(getSideQuests()), ({ map }) => map)
	const relics = Arr.groupBy(released(getRelics()), ({ map }) => map)

	/** The entries on one map, under a heading of their own. */
	const onMap = <T extends { readonly id: string; readonly title: string }>(
		map: (typeof maps)[number],
		entries: Readonly<Record<string, ReadonlyArray<T>>>,
		kind: string,
		href: (gameId: string, entry: T) => string,
	) =>
		Option.match(getGameByKey(map.game), {
			onNone: () => [],
			onSome: game =>
				Arr.map(entries[map.id] ?? [], entry => ({
					value: href(game.id, entry),
					label: entry.title,
					group: `${map.title} ${kind}`,
				})),
		})

	return [
		...Arr.flatMap(getGames(), game =>
			Arr.map(
				Arr.filter(released(maps), map => map.game === game.id && Option.isSome(map.mainQuest)),
				map => ({
					value: `/main-quests/${game.id}/${map.id}`,
					label: map.title,
					group: `${game.title} Main Quests`,
				}),
			),
		),
		...Arr.flatMap(maps, map =>
			onMap(
				map,
				sideQuests,
				"Side Quests",
				(gameId, quest) => `/side-quests/${gameId}/${map.id}/${quest.id}`,
			),
		),
		...Arr.flatMap(maps, map =>
			onMap(map, relics, "Relics", (gameId, relic) => `/relics/${gameId}/${relic.id}`),
		),
		...Arr.map(released(getZombies()), zombie => ({
			value: `/bestiary/${zombie.id}`,
			label: zombie.title,
			group: "Zombies",
		})),
		...Arr.map(released(getInteractiveMaps()), map => ({
			value: `/maps/${map.id}`,
			label: `${map.title} Interactive Map`,
			group: "Interactive Maps",
		})),
	]
}
