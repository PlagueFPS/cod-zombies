import type { Link } from "@/components/breadcrumbs"
import { QuestPageLoader } from "@/components/quest-page-loader"
import { getGameTitle } from "@/data/games"
import { getMapTitle } from "@/data/maps"

interface MainQuestPendingProps {
	gameId: string
	mapId: string
}

/** Load with `lazy`: a route's pending component ships on every page, and this needs the map registry. */
export default function MainQuestPending({ gameId, mapId }: MainQuestPendingProps) {
	const links: Link[] = [
		{ href: "/main-quests", title: "Main Quests" },
		{ href: "/main-quests", title: getGameTitle(gameId), search: { game: gameId } },
		{
			href: "/main-quests/$gameId/$mapId",
			title: getMapTitle(mapId),
			params: { gameId, mapId },
		},
	]

	return <QuestPageLoader mainQuest links={links} />
}
