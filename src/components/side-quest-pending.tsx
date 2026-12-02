import type { Link } from "@/components/breadcrumbs"
import { QuestPageLoader } from "@/components/quest-page-loader"
import { getGameTitle } from "@/data/games"
import { getMapTitle } from "@/data/maps"
import { capitalize } from "@/utils/shared-functions"

interface SideQuestPendingProps {
	gameId: string
	mapId: string
	questId: string
}

/** Load with `lazy`: a route's pending component ships on every page, and this needs the map registry. */
export default function SideQuestPending({ gameId, mapId, questId }: SideQuestPendingProps) {
	const links: Link[] = [
		{ href: "/side-quests", title: "Side Quests" },
		{ href: "/side-quests", title: getGameTitle(gameId), search: { game: gameId } },
		{ href: "/side-quests", title: getMapTitle(mapId), search: { game: gameId, map: mapId } },
		{
			href: "/side-quests/$gameId/$mapId/$questId",
			title: capitalize(questId),
			params: { gameId, mapId, questId },
		},
	]

	return <QuestPageLoader links={links} />
}
