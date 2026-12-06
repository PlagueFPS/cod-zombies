import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound, redirect } from "@tanstack/react-router"
import { Option, Predicate } from "effect"
import { lazy, Suspense } from "react"
import { type Link } from "@/components/breadcrumbs"
import { NewBadge } from "@/components/custom-badges"
import NotFoundContent from "@/components/not-found-content"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import { QuestGuideLayout } from "@/components/quest-guide-layout"
import { QuestPageLoader } from "@/components/quest-page-loader"
import { Badge } from "@/components/ui/badge"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { mdxComponentQueryOptions, mdxMetaQueryOptions } from "@/data/queries"
import { getOgImgUrl } from "@/data/server-functions/content"
import { type EncodedSideQuest, encodeSideQuest } from "@/utils/rsc-wire"
import { capitalize, createSeoTitle } from "@/utils/shared-functions"

const LazyPending = lazy(() => import("../components/side-quest-pending"))

export const Route = createFileRoute("/side-quests/$gameId/$mapId/$questId")({
	loader: async ({ params, context }) => {
		const [
			{ getGameByKey },
			{ getMapByKey },
			{ mdxComponentQueryOptions, mdxMetaQueryOptions },
			{ getAdjacentSideQuests, getSideQuestByKey },
		] = await Promise.all([
			import("../data/games"),
			import("../data/maps"),
			import("../data/queries"),
			import("../data/side-quests"),
		])

		const quest = getSideQuestByKey(params.questId).pipe(Option.getOrThrowWith(() => notFound()))

		if (quest.state.valueOrUndefined === "Coming Soon") throw notFound()

		const map = getMapByKey(quest.map).pipe(Option.getOrThrowWith(() => notFound()))

		if (params.gameId !== map.game || params.mapId !== map.id) {
			throw redirect({
				to: "/side-quests/$gameId/$mapId/$questId",
				params: { gameId: map.game, mapId: map.id, questId: quest.id },
				search: true,
				hash: true,
				statusCode: 308,
			})
		}

		const [opengraphUrl] = await Promise.all([
			getOgImgUrl({ data: { kind: "side-quests", id: quest.id } }),
			context.queryClient.prefetchQuery(mdxMetaQueryOptions(quest.id, quest.content)),
			context.queryClient.prefetchQuery(mdxComponentQueryOptions(quest.id, quest.content)),
		])

		if (!(Predicate.isNotNullish(opengraphUrl) && Predicate.isTruthy(opengraphUrl)))
			throw notFound()

		const game = getGameByKey(map.game).pipe(Option.getOrThrowWith(() => notFound()))
		const { prev, next } = getAdjacentSideQuests(quest.id)

		const title = createSeoTitle(`${quest.title} Side Quest`)
		const description = `Learn how to complete the ${quest.title} side quest/easter egg on ${map.title} with our detailed step-by-step walkthrough!`
		const shareUrl = `${context.serverUrl}/side-quests/${map.game}/${map.id}/${quest.id}`

		return {
			title,
			description,
			serverUrl: context.serverUrl,
			opengraphUrl,
			quest: { ...encodeSideQuest(quest), content: quest.content },
			map: { id: map.id, title: map.title, image: map.image },
			game: { id: game.id, title: game.title },
			prev: Option.match(prev, { onNone: () => null, onSome: encodeSideQuest }),
			next: Option.match(next, { onNone: () => null, onSome: encodeSideQuest }),
			shareUrl,
		}
	},
	head: ({ loaderData, params }) => ({
		meta: [
			{ title: loaderData?.title },
			{ name: "description", content: loaderData?.description },
			{ property: "og:title", content: loaderData?.title },
			{ property: "og:description", content: loaderData?.description },
			{
				property: "og:url",
				content: `${loaderData?.serverUrl}/side-quests/${params.gameId}/${params.mapId}/${params.questId}`,
			},
			{ property: "og:image", content: loaderData?.opengraphUrl },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{ property: "og:image:type", content: "image/jpeg" },
			{ property: "twitter:title", content: loaderData?.title },
			{ property: "twitter:description", content: loaderData?.description },
			{ property: "twitter:image", content: loaderData?.opengraphUrl },
			{
				property: "twitter:url",
				content: `${loaderData?.serverUrl}/side-quests/${params.gameId}/${params.mapId}/${params.questId}`,
			},
			{ property: "twitter:card", content: "summary_large_image" },
		],
		links: Predicate.isUndefined(loaderData)
			? []
			: [{ rel: "canonical", href: loaderData.shareUrl }],
	}),
	notFoundComponent: SideQuestNotFound,
	pendingComponent: SideQuestPending,
	component: SideQuestGuide,
	staleTime: Infinity,
})

function SideQuestGuide() {
	const { quest, map, game, next, prev, shareUrl } = Route.useLoaderData()
	const { data: meta } = useSuspenseQuery(mdxMetaQueryOptions(quest.id, quest.content))
	const { data: component } = useSuspenseQuery(mdxComponentQueryOptions(quest.id, quest.content))

	return (
		<QuestGuideLayout
			breadcrumbs={[
				{ title: "Side Quests", href: "/side-quests" },
				{ title: game.title, href: "/side-quests", search: { game: [game.id] } },
				{ title: map.title, href: "/side-quests", search: { map: [map.id] } },
				{
					title: quest.title,
					href: "/side-quests/$gameId/$mapId/$questId",
					params: { gameId: game.id, mapId: map.id, questId: quest.id },
				},
			]}
			image={map.image}
			imageAlt={map.title}
			title={quest.title}
			description={quest.description}
			badges={
				<>
					{quest.state === "New" ? <NewBadge /> : null}
					<Badge tone="map">{map.title}</Badge>
					<Badge tone="brand">{game.title}</Badge>
				</>
			}
			meta={meta}
			component={component}
			shareUrl={shareUrl}
		>
			{Predicate.isNotNullish(prev) && Predicate.isTruthy(prev) ? (
				<PrevOrNextQuestCard quest={prev} prev />
			) : null}
			{Predicate.isNotNullish(next) && Predicate.isTruthy(next) ? (
				<PrevOrNextQuestCard quest={next} />
			) : null}
		</QuestGuideLayout>
	)
}

interface PrevOrNextCard {
	quest: EncodedSideQuest
	prev?: boolean
}

function PrevOrNextQuestCard({ quest, prev }: PrevOrNextCard) {
	// SAFETY: We know the map & game key are valid because the quest is valid
	const map = getMapByKey(quest.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)

	return (
		<PrevOrNextCard
			to="/side-quests/$gameId/$mapId/$questId"
			params={{ gameId: game.id, mapId: map.id, questId: quest.id }}
			title={quest.title}
			description={quest.description}
			image={map.image}
			imageAlt={`${map.title} map image`}
			state={quest.state}
			badges={
				<>
					<Badge tone="map">{map.title}</Badge>
					<Badge tone="brand">{game.title}</Badge>
				</>
			}
			noun="Quest"
			prev={prev}
			className="lg:max-w-xl"
		/>
	)
}

function SideQuestPending() {
	const params = Route.useParams()

	return (
		<Suspense
			fallback={<QuestPageLoader links={[{ href: "/side-quests", title: "Side Quests" }]} />}
		>
			<LazyPending {...params} />
		</Suspense>
	)
}

function SideQuestNotFound() {
	const params = Route.useParams()

	const items: Link[] = [
		{ href: "/side-quests", title: "Side Quests" },
		{
			href: "/side-quests",
			title: capitalize(params.gameId),
			search: { game: params.gameId },
		},
		{
			href: "/side-quests",
			title: capitalize(params.mapId),
			search: { game: params.gameId, map: params.mapId },
		},
		{
			href: "/side-quests/$gameId/$mapId/$questId",
			title: capitalize(params.questId),
			params: { gameId: params.gameId, mapId: params.mapId, questId: params.questId },
		},
	]

	return <NotFoundContent items={items} resource="Side Quest" param={params.questId} />
}
