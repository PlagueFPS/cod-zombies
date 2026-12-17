import type { MapEntry } from "@/data/maps"
import { Array as Arr, Option } from "effect"
import { MainQuestCard } from "@/components/cards/quest-card"
import { getGames } from "@/data/games"
import { compareMapReleaseDescending, getMapsWithMainQuest } from "@/data/maps"
import { makeListingPage } from "@/listing/listing-page"
import {
	MAIN_QUEST_TIME_RANGE_FILTERS,
	mainQuestDifficultySlug,
	mainQuestMidpointMatchesAnyTimeSlug,
} from "@/listing/main-quest-filters"
import { AppRoute } from "@/routes"
import { MAIN_QUEST_DIFFICULTIES } from "@/utils/constants"
import { compareByOptionalSome, sortDifficulties } from "@/utils/sort"
import { getEstimatedTimeMidpoint, sortEstimatedTime } from "@/utils/time-range"

const quests = getMapsWithMainQuest()

const newestFirst = (a: MapEntry, b: MapEntry) =>
	compareMapReleaseDescending(a, b).pipe(Option.getOrElse(() => 0))

const easiestFirst = (a: MapEntry, b: MapEntry) =>
	compareByOptionalSome(a.difficulty, b.difficulty, sortDifficulties)

const hardestFirst = (a: MapEntry, b: MapEntry) =>
	compareByOptionalSome(b.difficulty, a.difficulty, sortDifficulties)

const shortestFirst = (a: MapEntry, b: MapEntry) =>
	compareByOptionalSome(a.estimatedTimeMins, b.estimatedTimeMins, sortEstimatedTime)

const longestFirst = (a: MapEntry, b: MapEntry) =>
	compareByOptionalSome(b.estimatedTimeMins, a.estimatedTimeMins, sortEstimatedTime)

export const MainQuestsPage = makeListingPage({
	name: "MainQuestsPage",
	title: "Main Quests",
	description:
		"Learn how to complete all main quests/easter eggs in COD Zombies with our detailed step-by-step guides.",
	image: "/opengraph-images/opengraph-main-quests.png",
	intro: "Discover the main story told from within the mode.",
	kind: "Quest",
	filterPlaceholder: "Game, Difficulty, Completion Time",
	toRoute: ({ page, sort, selection: { game = [], difficulty = [], time = [] } }) =>
		AppRoute.MainQuests({ search: { page, sort, game, difficulty, time } }),
	items: quests,
	pageSize: 12,
	filters: [
		{
			param: "difficulty",
			label: "Difficulty",
			options: Arr.map(
				Arr.filter(MAIN_QUEST_DIFFICULTIES, difficulty =>
					Arr.some(quests, quest => Option.contains(quest.difficulty, difficulty)),
				),
				difficulty => ({ value: mainQuestDifficultySlug(difficulty), label: difficulty }),
			),
			match: ({ difficulty }, slug) =>
				Option.exists(difficulty, difficulty => mainQuestDifficultySlug(difficulty) === slug),
		},
		{
			param: "time",
			label: "Completion Time",
			options: Arr.map(MAIN_QUEST_TIME_RANGE_FILTERS, ({ id, title }) => ({
				value: id,
				label: title,
			})),
			match: ({ estimatedTimeMins }, slug) =>
				Option.exists(estimatedTimeMins, time =>
					mainQuestMidpointMatchesAnyTimeSlug(getEstimatedTimeMidpoint(time), [slug]),
				),
		},
		{
			param: "game",
			label: "Game",
			options: Arr.map(
				Arr.filter(getGames(), game => Arr.some(quests, quest => quest.game === game.id)),
				({ id, title }) => ({ value: id, label: title }),
			),
			match: ({ game }, id) => game === id,
		},
	],
	sorts: [
		{ key: "latest", label: "Latest", compare: newestFirst },
		{ key: "oldest", label: "Oldest", compare: (a, b) => newestFirst(b, a) },
		{ key: "difficulty-asc", label: "Difficulty: Easy to Hard", compare: easiestFirst },
		{ key: "difficulty-desc", label: "Difficulty: Hard to Easy", compare: hardestFirst },
		{ key: "time-asc", label: "Completion Time: Shortest to Longest", compare: shortestFirst },
		{ key: "time-desc", label: "Completion Time: Longest to Shortest", compare: longestFirst },
	],
	card: (h, quest, { loading }) => MainQuestCard(h, { quest, loading }),
})
