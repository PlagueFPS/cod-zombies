import type { Html } from "effect/ui/html"
import { Option, Schema } from "effect"
import { PrevOrNextCard } from "@/components/cards/prev-or-next-card"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { findSideQuest, getAdjacentSideQuests, type SideQuest } from "@/data/side-quests"
import { GuideBody } from "@/guides/guide-body"
import { GuideLayout } from "@/guides/guide-layout"
import { guidePage } from "@/pages/guide-page"
import { AppRoute } from "@/routes"
import { pageHead } from "@/seo"
import { SITE_ORIGIN } from "@/utils/constants"
import { capitalize } from "@/utils/format"
import { opengraphImagePath } from "@/utils/opengraph-image-url"

const placeOf = (quest: SideQuest) => {
	const map = getMapByKey(quest.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)

	const path = AppRoute.SideQuest.href({
		params: { gameId: game.id, mapId: map.id, questId: quest.id },
	})

	return { map, game, path }
}

const QuestCard = <M>(h: Html.H<M>, quest: SideQuest, direction: "previous" | "next") => {
	const { map, game, path } = placeOf(quest)

	return PrevOrNextCard(h, {
		href: path,
		title: quest.title,
		description: quest.description,
		image: map.image,
		imageAlt: `${map.title} map image`,
		state: quest.state,
		game: game.title,
		map: map.title,
		noun: "Quest",
		direction,
	})
}

export const SideQuestPage = guidePage({
	name: "SideQuestPage",
	params: Schema.Struct({
		gameId: Schema.String,
		mapId: Schema.String,
		questId: Schema.String,
	}),
	find: findSideQuest,
	guideOf: ({ quest }) => quest.content,
	head: ({ quest, map }) =>
		pageHead({
			title: `${quest.title} Side Quest`,
			description: `Learn how to complete the ${quest.title} side quest/easter egg on ${map.title} with our detailed step-by-step walkthrough!`,
			path: placeOf(quest).path,
			image: Option.getOrUndefined(opengraphImagePath("side-quests", quest.id)),
		}),
	view: (h, { quest }, guide) => {
		const { map, game, path } = placeOf(quest)
		const { prev, next } = getAdjacentSideQuests(quest.id)

		return GuideLayout(h, {
			trail: [
				{ title: "Side Quests", href: "/side-quests" },
				{ title: game.title, href: AppRoute.SideQuests.href({ search: { game: [game.id] } }) },
				{ title: map.title, href: AppRoute.SideQuests.href({ search: { map: [map.id] } }) },
				{ title: quest.title, href: path },
			],
			image: map.image,
			imageAlt: map.title,
			title: quest.title,
			description: quest.description,
			game: game.title,
			map: map.title,
			state: quest.state,
			url: `${SITE_ORIGIN}${path}`,
			guide,
			body: GuideBody(h, { props: { guide } }),
			neighbors: [
				prev.pipe(
					Option.map(quest => QuestCard(h, quest, "previous")),
					Option.getOrNull,
				),
				next.pipe(
					Option.map(quest => QuestCard(h, quest, "next")),
					Option.getOrNull,
				),
			],
		})
	},
	missing: ({ gameId, mapId, questId }) => ({
		resource: "Side Quest",
		id: questId,
		listings: [
			{ title: "Side Quests", href: "/side-quests" },
			{
				title: capitalize(gameId),
				href: AppRoute.SideQuests.href({ search: { game: [gameId] } }),
			},
			{
				title: capitalize(mapId),
				href: AppRoute.SideQuests.href({ search: { game: [gameId], map: [mapId] } }),
			},
		],
	}),
})
