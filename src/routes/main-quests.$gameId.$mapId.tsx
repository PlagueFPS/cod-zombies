import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound, redirect } from "@tanstack/react-router"
import { cn } from "cn"
import { Option, Predicate } from "effect"
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react"
import { lazy, Suspense } from "react"
import { Breadcrumbs, type Link } from "@/components/breadcrumbs"
import { CardImageGlow } from "@/components/card-image-glow"
import { CompletionTimeDisplay } from "@/components/completion-time-display"
import { ComingSoonBadge, DifficultyBadge, NewBadge } from "@/components/custom-badges"
import { CustomLink } from "@/components/custom-link"
import { FeaturedImage } from "@/components/featured-image"
import { LastUpdatedDisplay } from "@/components/last-updated-display"
import { MdxContent } from "@/components/mdx-content"
import NotFoundContent from "@/components/not-found-content"
import { QuestPageLoader } from "@/components/quest-page-loader"
import { ShareButton } from "@/components/share-button"
import { TableOfContents } from "@/components/table-of-contents"
import { Badge } from "@/components/ui/badge"
import { getGameByKey } from "@/data/games"
import { mdxComponentQueryOptions, mdxMetaQueryOptions } from "@/data/queries"
import { getOgImgUrl } from "@/data/server-functions/content"
import { type EncodedMapEntry, encodeMap } from "@/utils/rsc-wire"
import { capitalize, createSeoTitle } from "@/utils/shared-functions"
import richStyles from "@/rich-text.module.css"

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
		<section className="-mt-10 flex w-full justify-center xl:mt-0">
			<div className="mx-auto flex w-svw flex-col items-center justify-start xl:mx-4">
				<div className="flex w-full flex-col xl:flex-row-reverse">
					<TableOfContents headings={meta.headings} />
					<article className="flex w-full min-w-0 flex-col items-center justify-center">
						<div className="relative mt-16 w-full xl:mt-8">
							<div className="pointer-events-none absolute top-4 right-0 left-0 mx-auto hidden aspect-video w-full max-w-7xl sm:dark:block">
								<CardImageGlow src={map.image} className="opacity-35 blur-3xl" />
							</div>
							<div className="relative mx-auto max-w-7xl">
								<FeaturedImage
									featuredImage={map.image}
									alt={map.title}
									width={1280}
									height={720}
									sizes="(max-width: 1280px) 100vw, 1280px"
									loading="eager"
									fetchPriority="high"
									preload
									className="overflow-hidden xl:rounded-lg"
								/>
								<div className="absolute -top-10 left-0 flex w-full justify-center pl-4 xl:pl-0">
									<Breadcrumbs
										links={[
											{ title: "Main Quests", href: "/main-quests" },
											{
												title: game.title,
												href: "/main-quests",
												search: { game: [game.id] },
											},
											{
												title: map.title,
												href: "/main-quests/$gameId/$mapId",
												params: { gameId: game.id, mapId: map.id },
											},
										]}
									/>
								</div>
							</div>
						</div>
						<div className="relative mt-8 mb-10 flex w-full max-w-7xl flex-col justify-center gap-2 border-b-2 px-4 md:mt-16 md:gap-4 md:px-8 md:pb-6">
							<div className="flex w-full flex-col-reverse items-start justify-between gap-4 md:flex-row md:items-center md:gap-0">
								<h2 className="text-gradient pb-2 text-3xl font-extrabold md:text-4xl lg:text-5xl dark:dark-text-gradient">
									{map.title}
								</h2>
								<div className="flex w-fit items-center justify-center gap-4">
									{map.state === "New" ? <NewBadge /> : null}
									{Predicate.isNotNullish(map.difficulty) && Predicate.isTruthy(map.difficulty) ? (
										<DifficultyBadge difficulty={map.difficulty} />
									) : null}
									<Badge tone="brand">{game.title}</Badge>
								</div>
							</div>
							{/* Cards clamp this to three lines, so the guide shows it in full. */}
							<p className="-mt-1 max-w-212 text-base text-pretty text-muted-foreground md:-mt-2 md:max-w-2xl">
								{map.description}
							</p>
							{/* Share sits beside the metadata: top right on mobile, end of the row on desktop. */}
							<div className="mt-4 flex items-start justify-between gap-4 pb-6 text-sm text-muted-foreground md:mt-0 md:items-center md:pb-0">
								<div className="flex flex-col items-start gap-2 md:flex-row md:items-center">
									<div className="flex items-center gap-1">
										<Calendar className="size-4" />
										<LastUpdatedDisplay
											lastModified={meta.lastModified}
											lastModifiedFormatted={meta.lastModifiedFormatted}
											lastModifiedRelative={meta.lastModifiedRelative}
										/>
									</div>
									<span className="hidden md:inline">&bull;</span>
									<div className="flex items-center gap-1">
										<Clock className="size-4" />
										<span>{meta.timeToRead} min read</span>
									</div>
									{Predicate.isNotNullish(map.estimatedTimeMins) &&
									Predicate.isTruthy(map.estimatedTimeMins) ? (
										<>
											<span className="hidden md:inline">&bull;</span>
											<CompletionTimeDisplay timeRange={map.estimatedTimeMins} />
										</>
									) : null}
								</div>
								<ShareButton
									url={shareUrl}
									className="-my-1.5 w-fit shrink-0 text-muted-foreground md:my-0"
								/>
							</div>
						</div>
						<div
							id="body"
							className={cn(
								"typeset relative mx-auto w-full max-w-6xl px-4",
								richStyles.body,
								richStyles.guide,
							)}
						>
							<MdxContent Component={component.Component} />
						</div>
						<div className="mt-8 flex w-full flex-col items-center justify-center gap-4 xl:flex-row">
							{Predicate.isNotNullish(prev) && Predicate.isTruthy(prev) ? (
								<PrevOrNextMapCard map={prev} prev />
							) : null}
							{Predicate.isNotNullish(next) && Predicate.isTruthy(next) ? (
								<PrevOrNextMapCard map={next} />
							) : null}
						</div>
					</article>
				</div>
			</div>
		</section>
	)
}

interface PrevOrNextCard {
	map: EncodedMapEntry
	prev?: boolean
}

function PrevOrNextMapCard({ map, prev }: PrevOrNextCard) {
	const alt = `${map.title} map image`
	// SAFETY: We know the game key is valid because the map is valid
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)
	const isComingSoon = map.state === "Coming Soon"

	return (
		<CustomLink
			to="/main-quests/$gameId/$mapId"
			params={{ gameId: map.game, mapId: map.id }}
			className={cn(
				"group w-full max-w-sm overflow-hidden rounded-lg border-2 shadow-sm transition-transform duration-200 ease-out hover:outline-2 hover:outline-primary focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none lg:max-w-xl dark:shadow-none pointer-coarse:active:scale-[0.98] motion-safe:pointer-fine:hover:-translate-y-1",
				{
					"pointer-events-none opacity-50": isComingSoon,
				},
			)}
			tabIndex={isComingSoon ? -1 : 0}
			aria-disabled={isComingSoon}
			disabled={isComingSoon}
		>
			<article
				className={cn(
					"relative flex h-full flex-col items-center overflow-hidden px-2 py-4 xl:h-48 xl:flex-row",
					{
						"xl:flex-row-reverse": prev,
					},
				)}
			>
				<div
					className={cn("absolute top-2 right-2 z-50 flex w-fit items-center justify-center gap-1")}
				>
					{isComingSoon ? <ComingSoonBadge /> : map.state === "New" ? <NewBadge /> : null}
					{Predicate.isNotNullish(map.difficulty) && Predicate.isTruthy(map.difficulty) ? (
						<DifficultyBadge difficulty={map.difficulty} />
					) : null}
					<Badge tone="brand">{game.title}</Badge>
				</div>
				<CardImageGlow src={map.image} className="scale-110 opacity-35" />
				<div className="relative z-20 flex h-full w-full max-w-sm items-center justify-center overflow-hidden rounded-lg">
					<FeaturedImage
						featuredImage={map.image}
						alt={alt}
						width={384}
						height={176}
						sizes="(max-width: 1280px) 320px, 384px"
						className="h-full rounded-lg object-cover"
					/>
				</div>
				<div className="relative z-20 flex h-full w-full flex-col justify-center gap-2 px-4 pt-4 xl:pt-6">
					<h3
						className={cn(
							"text-xl font-semibold transition-colors group-hover:text-primary group-focus-visible:text-primary",
							{
								truncate: map.title.length > 20,
							},
						)}
					>
						{map.title}
					</h3>
					<p className="line-clamp-3 text-sm text-ellipsis">{map.description}</p>
					<div
						className={cn(
							"mt-auto flex items-center pb-2 transition-colors group-hover:text-primary group-focus-visible:text-primary",
							{
								"xl:-ml-2": prev,
								"xl:-mr-2": !(Predicate.isNotNullish(prev) && Predicate.isTruthy(prev)),
							},
						)}
					>
						{Predicate.isNotNullish(prev) && Predicate.isTruthy(prev) ? (
							<>
								<ChevronLeft />
								<span>Previous Map</span>
							</>
						) : (
							<>
								<span className="ml-auto">Next Map</span>
								<ChevronRight />
							</>
						)}
					</div>
				</div>
			</article>
		</CustomLink>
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
