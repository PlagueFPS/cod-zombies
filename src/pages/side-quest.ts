import type { Guide } from "@/guides/guide"
import type { Html } from "effect/ui/html"
import { Option } from "effect"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { getAdjacentSideQuests, getSideQuestByKey, type SideQuest } from "@/data/side-quests"
import { guideBody } from "@/guides/guide-body"
import { GuideLayout } from "@/guides/guide-layout"
import { loadGuide } from "@/guides/load-guide"
import { pageHead } from "@/page-head"
import { missingPage, staticPage } from "@/pages/static-page"
import { AppRoute } from "@/routes"
import { SITE_ORIGIN } from "@/utils/constants"
import { opengraphImagePath } from "@/utils/opengraph-image-url"
import { capitalize } from "@/utils/shared-functions"

const guides = import.meta.glob<Guide>("../content/side-quests/*.md", { import: "default" })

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

type Params = Extract<AppRoute, { readonly _tag: "SideQuest" }>["params"]

const sideQuestPage = (quest: SideQuest, guide: Guide) => {
	const { map, game, path } = placeOf(quest)
	const { prev, next } = getAdjacentSideQuests(quest.id)
	const Body = guideBody(guide)

	return staticPage({
		name: "SideQuestPage",
		head: pageHead({
			title: `${quest.title} Side Quest`,
			description: `Learn how to complete the ${quest.title} side quest/easter egg on ${map.title} with our detailed step-by-step walkthrough!`,
			path,
			image: Option.getOrUndefined(opengraphImagePath("side-quests", quest.id)),
		}),
		view: h =>
			GuideLayout(h, {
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
				body: Body(h, {}),
				neighbors: [
					Option.getOrNull(Option.map(prev, quest => QuestCard(h, quest, "previous"))),
					Option.getOrNull(Option.map(next, quest => QuestCard(h, quest, "next"))),
				],
			}),
	})
}

export const loadSideQuestPage = ({ gameId, mapId, questId }: Params) =>
	getSideQuestByKey(questId).pipe(
		Option.filter(({ state }) => !Option.contains(state, "Coming Soon")),
		Option.match({
			onNone: () =>
				Promise.resolve(
					missingPage({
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
				),
			onSome: quest => loadGuide(guides, quest.content).then(guide => sideQuestPage(quest, guide)),
		}),
	)
