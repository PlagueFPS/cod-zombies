import type { MainQuestDifficulty, MapEntry } from "@/data/maps"
import { createFileRoute } from "@tanstack/react-router"
import { Option, Array as Arr, Predicate } from "effect"
import { Breadcrumbs } from "@/components/breadcrumbs"
import {
	GridFilters,
	toFilterGroup,
	type FilterGroup,
	type FilterOption,
} from "@/components/grid-filters"
import { GridPagination } from "@/components/grid-pagination"
import { GridSection } from "@/components/grid-section"
import { GridSort } from "@/components/grid-sort"
import { QuestGrid } from "@/components/quest-grid"
import {
	MAIN_QUEST_TIME_RANGE_FILTERS,
	mainQuestDifficultySearchParam,
	mainQuestDifficultySlug,
	mainQuestMidpointMatchesAnyTimeSlug,
} from "@/data/main-quest-filters"
import { LIST_PAGE_CACHE_HEADERS } from "@/utils/constants"
import {
	applyFilters,
	applySort,
	paginate,
	type FilterSpec,
	type SortSpec,
} from "@/utils/filter-helpers"
import { encodeMap } from "@/utils/rsc-wire"
import {
	compareByOptionalSome,
	createSeoTitle,
	getEstimatedTimeMidpoint,
	slugify,
	sortDifficulties,
	sortEstimatedTime,
} from "@/utils/shared-functions"
import { StandardMainQuestSearchParamsSchema } from "@/utils/validation-schemas"

const TIME_SLUGS = Arr.map(MAIN_QUEST_TIME_RANGE_FILTERS, range => range.id)

function matchingSlugs<S extends string>(values: string[] | undefined, allowed: readonly S[]) {
	if (!(Predicate.isNotNullish(values) && Predicate.isTruthy(values))) return undefined

	const matched = Arr.filter(values, (value): value is S =>
		Arr.some(allowed, slug => slug === value),
	)

	return matched.length > 0 ? matched : undefined
}

export const Route = createFileRoute("/main-quests/")({
	validateSearch: StandardMainQuestSearchParamsSchema,
	loaderDeps: ({ search }) => ({
		game: search.game,
		difficulty: search.difficulty,
		time: search.time,
		sort: search.sort,
		page: search.page ?? 1,
	}),
	loader: async ({ deps, context }) => {
		const [
			{ getGames },
			{ compareMapReleaseDescending, getMainQuestSortOptions, getMapsWithMainQuest },
		] = await Promise.all([import("../data/games"), import("../data/maps")])

		const serverUrl = context.serverUrl
		const title = createSeoTitle("Main Quests")

		const description =
			"Learn how to complete all main quests/easter eggs in COD Zombies with our detailed step-by-step guides."

		const allMainQuests = getMapsWithMainQuest()
		const games = getGames()

		const filterSpecs: FilterSpec<MapEntry>[] = [
			{
				values: deps.game,
				match: (item, id) => item.game === id,
			},
			{
				values: deps.difficulty,
				match: (item, slug) =>
					Option.isSome(item.difficulty) && mainQuestDifficultySlug(item.difficulty.value) === slug,
			},
			{
				values: deps.time,
				match: item => {
					if (Option.isNone(item.estimatedTimeMins)) return false
					const midpoint = getEstimatedTimeMidpoint(item.estimatedTimeMins.value)

					return mainQuestMidpointMatchesAnyTimeSlug(midpoint, deps.time)
				},
			},
		]

		const sortSpecs: SortSpec<MapEntry>[] = [
			{
				key: "latest",
				compare: (a, b) => compareMapReleaseDescending(a, b).pipe(Option.getOrElse(() => 0)),
			},
			{
				key: "oldest",
				compare: (a, b) => compareMapReleaseDescending(b, a).pipe(Option.getOrElse(() => 0)),
			},
			{
				key: "difficulty-asc",
				compare: (a, b) => compareByOptionalSome(a.difficulty, b.difficulty, sortDifficulties),
			},
			{
				key: "difficulty-desc",
				compare: (a, b) => compareByOptionalSome(b.difficulty, a.difficulty, sortDifficulties),
			},
			{
				key: "time-asc",
				compare: (a, b) =>
					compareByOptionalSome(a.estimatedTimeMins, b.estimatedTimeMins, sortEstimatedTime),
			},
			{
				key: "time-desc",
				compare: (a, b) =>
					compareByOptionalSome(b.estimatedTimeMins, a.estimatedTimeMins, sortEstimatedTime),
			},
		]

		const filtered = applyFilters(allMainQuests, filterSpecs)
		const sorted = applySort(filtered, deps.sort, sortSpecs, "latest")
		const pageResult = paginate(sorted, deps.page)

		const questGames = new Set<string>(Arr.map(allMainQuests, q => q.game))
		const questDifficulties = new Set<MainQuestDifficulty>()

		for (const quest of allMainQuests) {
			if (Option.isSome(quest.difficulty)) {
				questDifficulties.add(quest.difficulty.value)
			}
		}

		const gameFilters = Arr.flatMap(games, game =>
			questGames.has(game.id) ? [{ value: game.id, label: game.title }] : [],
		)

		const difficultyFilters = Arr.map(
			Array.from(questDifficulties).sort(sortDifficulties),
			difficulty => ({
				value: mainQuestDifficultySlug(difficulty),
				label: difficulty,
			}),
		)

		const timeFilters = Arr.map(MAIN_QUEST_TIME_RANGE_FILTERS, range => ({
			value: range.id,
			label: range.title,
		}))

		return {
			serverUrl,
			title,
			description,
			mainQuests: Arr.map(pageResult.items, encodeMap),
			totalCount: pageResult.totalCount,
			pageSize: pageResult.pageSize,
			sortOptions: getMainQuestSortOptions(),
			gameFilters,
			difficultyFilters,
			timeFilters,
		}
	},
	headers: ({ loaderData }) =>
		Predicate.isUndefined(loaderData) ? undefined : LIST_PAGE_CACHE_HEADERS,
	head: ({ loaderData }) => ({
		meta: [
			{ title: loaderData?.title },
			{ name: "description", content: loaderData?.description },
			{ property: "og:title", content: loaderData?.title },
			{ property: "og:description", content: loaderData?.description },
			{ property: "og:url", content: `${loaderData?.serverUrl}/main-quests` },
			{
				property: "og:image",
				content: `${loaderData?.serverUrl}/opengraph-images/opengraph-main-quests.png`,
			},
			{ property: "og:image:height", content: "1200" },
			{ property: "og:image:width", content: "630" },
			{ property: "og:image:type", content: "image/png" },
			{ property: "twitter:title", content: loaderData?.title },
			{ property: "twitter:description", content: loaderData?.description },
			{
				property: "twitter:image",
				content: `${loaderData?.serverUrl}/opengraph-images/opengraph-main-quests.png`,
			},
			{ property: "twitter:card", content: "summary_large_image" },
		],
		links: [{ rel: "canonical", href: `${loaderData?.serverUrl}/main-quests` }],
	}),
	component: MainQuests,
	staleTime: Infinity,
})

function MainQuests() {
	const data = Route.useLoaderData()
	const { difficulty, game, time, page } = Route.useSearch()
	const navigate = Route.useNavigate()

	const groups: FilterGroup[] = [
		toFilterGroup("Difficulty", data.difficultyFilters),
		toFilterGroup("Completion Time", data.timeFilters),
		toFilterGroup("Game", data.gameFilters),
	]

	const filterValue: FilterOption[] = []

	for (const g of groups) {
		const values = Arr.filter(
			g.items,
			i =>
				(Predicate.isNotNullish(difficulty) && Arr.some(difficulty, d => d === i.value)) ||
				(Predicate.isNotNullish(game) && Arr.some(game, g => g === i.value)) ||
				(Predicate.isNotNullish(time) && Arr.some(time, t => t === i.value)),
		)

		if (values.length > 0) filterValue.push(...values)
	}

	const onFilterChange = (next: FilterOption[]) => {
		const selected = new Map<string, string[]>()

		for (const g of groups) {
			const value = Arr.flatMap(g.items, item =>
				Arr.some(next, selected => selected.value === item.value) ? [item.value] : [],
			)

			if (value.length > 0) {
				selected.set(slugify(g.label), value)
			}
		}

		void navigate({
			search: prev => ({
				...prev,
				page: undefined,
				game: selected.get("game"),
				difficulty: mainQuestDifficultySearchParam(
					Option.fromUndefinedOr(selected.get("difficulty")),
				).pipe(Option.getOrUndefined),
				time: matchingSlugs(selected.get("completion-time"), TIME_SLUGS),
			}),
			replace: true,
		})
	}

	return (
		<div className="flex w-full flex-col items-center justify-center">
			<div className="container flex flex-col items-center justify-center gap-6">
				<Breadcrumbs links={[{ title: "Main Quests", href: "/main-quests" }]} />
				<GridSection title="Main Quests">
					<p className="-mt-6 mb-2 text-muted-foreground sm:text-lg">
						Discover the main story told from within the mode.
					</p>
					<div className="flex w-full flex-col items-center justify-between gap-2 md:flex-row">
						<GridFilters
							groups={groups}
							value={filterValue}
							onValueChange={onFilterChange}
							placeholder="Game, Difficulty, Completion Time"
						/>
						<GridSort from="/main-quests/" options={data.sortOptions} />
					</div>
					<QuestGrid quests={data.mainQuests} />
					<GridPagination
						from="/main-quests/"
						page={page ?? 1}
						totalCount={data.totalCount}
						pageSize={data.pageSize}
					/>
				</GridSection>
			</div>
		</div>
	)
}
