import type { SideQuest } from "@/data/side-quests"
import { Array as Arr, Option } from "effect"
import { SideQuestCard } from "@/components/quest-card"
import { getGames } from "@/data/games"
import { getMapByKey, getMaps } from "@/data/maps"
import { getSideQuests } from "@/data/side-quests"
import { makeListingPage } from "@/listing/listing-page"
import { AppRoute } from "@/routes"
import { compareByOptionalSome, sortDates } from "@/utils/shared-functions"

const quests = getSideQuests()

const isInGame = (quest: SideQuest, gameId: string) =>
	Option.exists(getMapByKey(quest.map), map => map.game === gameId)

const oldestFirst = (a: SideQuest, b: SideQuest) =>
	compareByOptionalSome(getMapByKey(a.map), getMapByKey(b.map), (a, b) =>
		sortDates(a.releaseDate, b.releaseDate),
	)

const newestFirst = (a: SideQuest, b: SideQuest) =>
	compareByOptionalSome(getMapByKey(a.map), getMapByKey(b.map), (a, b) =>
		sortDates(b.releaseDate, a.releaseDate),
	)

export const SideQuestsPage = makeListingPage({
	name: "SideQuestsPage",
	title: "Side Quests",
	description:
		"Learn how to complete hidden Side Quests/Easter Eggs in COD Zombies with our detailed step-by-step guides.",
	image: "/opengraph-images/opengraph-side-quests.png",
	intro: "Discover the hidden secrets and rewards beyond the main story.",
	kind: "Quest",
	filterPlaceholder: "Game or Map",
	toRoute: ({ page, sort, selection: { game = [], map = [] } }) =>
		AppRoute.SideQuests({ search: { page, sort, game, map } }),
	items: quests,
	pageSize: 12,
	filters: [
		{
			param: "game",
			label: "Game",
			options: Arr.map(
				Arr.filter(getGames(), game => Arr.some(quests, quest => isInGame(quest, game.id))),
				({ id, title }) => ({ value: id, label: title }),
			),
			match: isInGame,
		},
		{
			param: "map",
			label: "Map",
			options: Arr.map(
				Arr.filter(getMaps(), map => Arr.some(quests, quest => quest.map === map.id)),
				({ id, title }) => ({ value: id, label: title }),
			),
			match: ({ map }, id) => map === id,
		},
	],
	sorts: [
		{ key: "latest", label: "Latest", compare: newestFirst },
		{ key: "oldest", label: "Oldest", compare: oldestFirst },
	],
	card: (h, quest, { loading }) => SideQuestCard(h, { quest, loading }),
})
