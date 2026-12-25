import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Option, Schema } from "effect"
import { Clock } from "lucide"
import { PrevOrNextCard } from "@/components/cards/prev-or-next-card"
import { Icon } from "@/components/icons/icon"
import { DifficultyMeter } from "@/components/meter"
import { getGameByKey } from "@/data/games"
import { findMainQuest, getAdjacentMaps, type MapEntry } from "@/data/maps"
import { GuideBody } from "@/guides/guide-body"
import { GuideLayout } from "@/guides/guide-layout"
import { guidePage } from "@/pages/guide-page"
import { AppRoute } from "@/routes"
import { pageHead } from "@/seo"
import { SITE_ORIGIN } from "@/utils/constants"
import { capitalize } from "@/utils/format"
import { opengraphImagePath } from "@/utils/opengraph-image-url"
import { formatEstimatedTimeMidpoint } from "@/utils/time-range"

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
			map.difficulty.pipe(
				Option.map(difficulty => DifficultyMeter(h, { difficulty })),
				Option.getOrNull,
			),
			map.estimatedTimeMins.pipe(
				Option.map(time =>
					h.span
						.class(cn("inline-flex items-center gap-1.5 font-medium tabular-nums"))
						.children(Icon(h, Clock, cn("size-3.5")), formatEstimatedTimeMidpoint(time)),
				),
				Option.getOrNull,
			),
		],
		noun: "Map",
		direction,
	})

export const MainQuestPage = guidePage({
	name: "MainQuestPage",
	params: Schema.Struct({ gameId: Schema.String, mapId: Schema.String }),
	find: findMainQuest,
	guideOf: ({ content }) => content,
	head: ({ map }) =>
		pageHead({
			title: `${map.title} Main Quest`,
			description: `Learn how to complete the main quest/easter egg for the ${map.title} zombies map with our detailed step-by-step walkthrough!`,
			path: pathOf(map),
			image: Option.getOrUndefined(opengraphImagePath("main-quests", map.id)),
		}),
	view: (h, { map }, guide) => {
		const game = gameOf(map)
		const path = pathOf(map)
		const { prev, next } = getAdjacentMaps(map.id)

		return GuideLayout(h, {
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
			body: GuideBody(h, { props: { guide } }),
			neighbors: [
				prev.pipe(
					Option.map(map => MapCard(h, map, "previous")),
					Option.getOrNull,
				),
				next.pipe(
					Option.map(map => MapCard(h, map, "next")),
					Option.getOrNull,
				),
			],
		})
	},
	missing: ({ gameId, mapId }) => ({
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
})
