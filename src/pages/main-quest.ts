import type { Guide } from "@/guides/guide"
import type { Html } from "effect/ui/html"
import { Option } from "effect"
import { Clock } from "lucide"
import { Icon } from "@/components/icon"
import { DifficultyMeter } from "@/components/meter"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import { getGameByKey } from "@/data/games"
import { getAdjacentMaps, getMapByKey, type MapEntry } from "@/data/maps"
import { guideBody } from "@/guides/guide-body"
import { GuideLayout } from "@/guides/guide-layout"
import { loadGuide } from "@/guides/load-guide"
import { pageHead } from "@/page-head"
import { missingPage, staticPage } from "@/pages/static-page"
import { AppRoute } from "@/routes"
import { SITE_ORIGIN } from "@/utils/constants"
import { opengraphImagePath } from "@/utils/opengraph-image-url"
import { capitalize, formatEstimatedTimeMidpoint } from "@/utils/shared-functions"

const guides = import.meta.glob<Guide>("../content/main-quests/*.md", { import: "default" })

const pathOf = (map: MapEntry) =>
	AppRoute.MainQuest.href({ params: { gameId: map.game, mapId: map.id } })

const gameOf = (map: MapEntry) => getGameByKey(map.game).pipe(Option.getOrThrow)

const MapCard = <M>(h: Html.H<M>, map: MapEntry, direction: "previous" | "next") =>
	PrevOrNextCard(h, {
		href: pathOf(map),
		title: map.title,
		description: map.description,
		image: map.image,
		imageAlt: `${map.title} map image`,
		state: map.state,
		game: gameOf(map).title,
		facts: [
			Option.getOrNull(
				Option.map(map.difficulty, difficulty => DifficultyMeter(h, { difficulty })),
			),
			Option.getOrNull(
				Option.map(map.estimatedTimeMins, time =>
					h.span
						.class("inline-flex items-center gap-1.5 font-medium tabular-nums")
						.children(Icon(h, Clock, "size-3.5"), formatEstimatedTimeMidpoint(time)),
				),
			),
		],
		noun: "Map",
		direction,
	})

type Params = Extract<AppRoute, { readonly _tag: "MainQuest" }>["params"]

const mainQuestPage = (map: MapEntry, guide: Guide) => {
	const game = gameOf(map)
	const path = pathOf(map)
	const { prev, next } = getAdjacentMaps(map.id)
	const Body = guideBody(guide)

	return staticPage({
		name: "MainQuestPage",
		head: pageHead({
			title: `${map.title} Main Quest`,
			description: `Learn how to complete the main quest/easter egg for the ${map.title} zombies map with our detailed step-by-step walkthrough!`,
			path,
			image: Option.getOrUndefined(opengraphImagePath("main-quests", map.id)),
		}),
		view: h =>
			GuideLayout(h, {
				trail: [
					{ title: "Main Quests", href: "/main-quests" },
					{ title: game.title, href: AppRoute.MainQuests.href({ search: { game: [game.id] } }) },
					{ title: map.title, href: path },
				],
				image: map.image,
				imageAlt: map.title,
				title: map.title,
				description: map.description,
				game: game.title,
				state: map.state,
				difficulty: map.difficulty,
				time: map.estimatedTimeMins,
				url: `${SITE_ORIGIN}${path}`,
				guide,
				body: Body(h, {}),
				neighbors: [
					Option.getOrNull(Option.map(prev, map => MapCard(h, map, "previous"))),
					Option.getOrNull(Option.map(next, map => MapCard(h, map, "next"))),
				],
			}),
	})
}

export const loadMainQuestPage = ({ gameId, mapId }: Params) => {
	const found = getMapByKey(mapId).pipe(
		Option.filter(({ state }) => !Option.contains(state, "Coming Soon")),
		Option.flatMap(map => Option.map(map.mainQuest, path => ({ map, path }))),
	)

	return Option.match(found, {
		onNone: () =>
			Promise.resolve(
				missingPage({
					resource: "Main Quest",
					id: mapId,
					listings: [
						{ title: "Main Quests", href: "/main-quests" },
						{
							title: capitalize(gameId),
							href: AppRoute.MainQuests.href({ search: { game: [gameId] } }),
						},
					],
				}),
			),
		onSome: ({ map, path }) => loadGuide(guides, path).then(guide => mainQuestPage(map, guide)),
	})
}
