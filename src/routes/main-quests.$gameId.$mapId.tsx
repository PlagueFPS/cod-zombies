import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound, redirect } from "@tanstack/react-router"
import { Option, Predicate } from "effect"
import { ClockIcon } from "lucide-react"
import { lazy, Suspense } from "react"
import { type Link } from "@/components/breadcrumbs"
import { DifficultyMeter } from "@/components/meter"
import NotFoundContent from "@/components/not-found-content"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import { QuestGuideLayout } from "@/components/quest-guide-layout"
import { QuestPageLoader } from "@/components/quest-page-loader"
import { getGameByKey } from "@/data/games"
import { mdxComponentQueryOptions, mdxMetaQueryOptions } from "@/data/queries"
import { getOgImgUrl } from "@/data/server-functions/content"
import { type EncodedMapEntry, encodeMap } from "@/utils/rsc-wire"
import { capitalize, createSeoTitle, formatEstimatedTimeMidpoint } from "@/utils/shared-functions"

const LazyPending = lazy(() => import("../components/main-quest-pending"))

export const Route = createFileRoute("/main-quests/$gameId/$mapId")({
	loader: async ({ params, context }) => {
		const [
			{ getGameByKey },
			{ getAdjacentMaps, getMapByKey },
			{ mdxComponentQueryOptions, mdxMetaQueryOptions },
		] = await Promise.all([
			import("../data/games"),
			import("../data/maps"),
			import("../data/queries"),
		])

		const map = getMapByKey(params.mapId).pipe(Option.getOrThrowWith(() => notFound()))

		if (map.state.valueOrUndefined === "Coming Soon") throw notFound()

		if (Option.isNone(map.mainQuest)) throw notFound()

		if (params.gameId !== map.game) {
			throw redirect({
				to: "/main-quests/$gameId/$mapId",
				params: { gameId: map.game, mapId: map.id },
				search: true,
				hash: true,
				statusCode: 308,
			})
		}

		const [opengraphUrl] = await Promise.all([
			getOgImgUrl({ data: { kind: "main-quests", id: map.id } }),
			context.queryClient.prefetchQuery(mdxMetaQueryOptions(map.id, map.mainQuest.value)),
			context.queryClient.prefetchQuery(mdxComponentQueryOptions(map.id, map.mainQuest.value)),
		])

		if (!(Predicate.isNotNullish(opengraphUrl) && Predicate.isTruthy(opengraphUrl)))
			throw notFound()

		const game = getGameByKey(map.game).pipe(Option.getOrThrowWith(() => notFound()))
		const { prev, next } = getAdjacentMaps(map.id)

		const title = createSeoTitle(`${map.title} Main Quest`)
		const description = `Learn how to complete the main quest/easter egg for the ${map.title} zombies map with our detailed step-by-step walkthrough!`
		const shareUrl = `${context.serverUrl}/main-quests/${map.game}/${map.id}`

		return {
			title,
			description,
			serverUrl: context.serverUrl,
			opengraphUrl,
			map: { ...encodeMap(map), mainQuest: map.mainQuest.value },
			game: { id: game.id, title: game.title },
			prev: Option.match(prev, { onNone: () => null, onSome: encodeMap }),
			next: Option.match(next, { onNone: () => null, onSome: encodeMap }),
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
				content: `${loaderData?.serverUrl}/main-quests/${params.gameId}/${params.mapId}`,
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
				content: `${loaderData?.serverUrl}/main-quests/${params.gameId}/${params.mapId}`,
			},
			{ property: "twitter:card", content: "summary_large_image" },
		],
		links: Predicate.isUndefined(loaderData)
			? []
			: [{ rel: "canonical", href: loaderData.shareUrl }],
	}),
	notFoundComponent: MainQuestNotFound,
	pendingComponent: MainQuestPending,
	component: MainQuestGuide,
	staleTime: Infinity,
})

function MainQuestGuide() {
	const { map, game, next, prev, shareUrl } = Route.useLoaderData()
	const { data: meta } = useSuspenseQuery(mdxMetaQueryOptions(map.id, map.mainQuest))
	const { data: component } = useSuspenseQuery(mdxComponentQueryOptions(map.id, map.mainQuest))

	return (
		<QuestGuideLayout
			breadcrumbs={[
				{ title: "Main Quests", href: "/main-quests" },
				{ title: game.title, href: "/main-quests", search: { game: [game.id] } },
				{
					title: map.title,
					href: "/main-quests/$gameId/$mapId",
					params: { gameId: game.id, mapId: map.id },
				},
			]}
			image={map.image}
			title={map.title}
			description={map.description}
			game={game.title}
			state={Option.fromNullishOr(map.state)}
			difficulty={Option.fromNullishOr(map.difficulty)}
			meta={meta}
			component={component}
			shareUrl={shareUrl}
			estimatedTime={map.estimatedTimeMins}
		>
			{Predicate.isNotNullish(prev) && Predicate.isTruthy(prev) ? (
				<PrevOrNextMapCard map={prev} prev />
			) : null}
			{Predicate.isNotNullish(next) && Predicate.isTruthy(next) ? (
				<PrevOrNextMapCard map={next} />
			) : null}
		</QuestGuideLayout>
	)
}

interface PrevOrNextCard {
	map: EncodedMapEntry
	prev?: boolean
}

function PrevOrNextMapCard({ map, prev }: PrevOrNextCard) {
	// SAFETY: We know the game key is valid because the map is valid
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)

	return (
		<PrevOrNextCard
			to="/main-quests/$gameId/$mapId"
			params={{ gameId: map.game, mapId: map.id }}
			title={map.title}
			description={map.description}
			image={map.image}
			imageAlt={`${map.title} map image`}
			state={map.state}
			game={game.title}
			facts={
				<>
					{Predicate.isNotNullish(map.difficulty) ? (
						<DifficultyMeter difficulty={map.difficulty} />
					) : null}
					{Predicate.isNotNullish(map.estimatedTimeMins) ? (
						<span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
							<ClockIcon aria-hidden className="size-3.5" />
							{formatEstimatedTimeMidpoint(map.estimatedTimeMins)}
						</span>
					) : null}
				</>
			}
			noun="Map"
			prev={prev}
		/>
	)
}

function MainQuestPending() {
	const params = Route.useParams()

	return (
		<Suspense
			fallback={
				<QuestPageLoader mainQuest links={[{ href: "/main-quests", title: "Main Quests" }]} />
			}
		>
			<LazyPending {...params} />
		</Suspense>
	)
}

function MainQuestNotFound() {
	const params = Route.useParams()

	const items: Link[] = [
		{ href: "/main-quests", title: "Main Quests" },
		{ href: "/main-quests", title: capitalize(params.gameId), search: { game: params.gameId } },
		{
			href: "/main-quests/$gameId/$mapId",
			title: capitalize(params.mapId),
			params: { gameId: params.gameId, mapId: params.mapId },
		},
	]

	return <NotFoundContent items={items} resource="Main Quest" param={params.mapId} />
}
