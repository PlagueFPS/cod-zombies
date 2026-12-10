import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound, redirect } from "@tanstack/react-router"
import { cn } from "cn"
import { Option, Predicate } from "effect"
import { Calendar, Clock, Hourglass, Link2Icon } from "lucide-react"
import { Breadcrumbs, type Link } from "@/components/breadcrumbs"
import { CompletionTimeDisplay } from "@/components/completion-time-display"
import { FeaturedImage } from "@/components/featured-image"
import { Dot, GuideEyebrow } from "@/components/guide-eyebrow"
import ImageLoader from "@/components/image-loader"
import { LastUpdatedDisplay } from "@/components/last-updated-display"
import { MdxContent } from "@/components/mdx-content"
import { RelicTypeLabel } from "@/components/meter"
import NotFoundContent from "@/components/not-found-content"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import PrevOrNextLoader from "@/components/prev-or-next-card-loader"
import { RichBlockquote } from "@/components/rich-blockquote"
import { ShareButton } from "@/components/share-button"
import { TableOfContents } from "@/components/table-of-contents"
import { TableOfContentsLoader } from "@/components/table-of-contents-loader"
import { Skeleton } from "@/components/ui/skeleton"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { mdxComponentQueryOptions, mdxMetaQueryOptions } from "@/data/queries"
import { getOgImgUrl } from "@/data/server-functions/content"
import { type EncodedRelic, encodeRelic } from "@/utils/rsc-wire"
import { capitalize, createSeoTitle, formatEstimatedTimeMidpoint } from "@/utils/shared-functions"
import richStyles from "@/rich-text.module.css"

export const Route = createFileRoute("/relics/$gameId/$relicId")({
	loader: async ({ params, context }) => {
		const [
			{ getGameByKey },
			{ getMapByKey },
			{ mdxComponentQueryOptions, mdxMetaQueryOptions },
			{ getAdjacentRelics, getRelicByKey },
		] = await Promise.all([
			import("../data/games"),
			import("../data/maps"),
			import("../data/queries"),
			import("../data/relics"),
		])

		const relic = getRelicByKey(params.relicId).pipe(Option.getOrThrowWith(() => notFound()))

		if (relic.state.valueOrUndefined === "Coming Soon") throw notFound()

		const map = getMapByKey(relic.map).pipe(Option.getOrThrowWith(() => notFound()))

		if (params.gameId !== map.game) {
			throw redirect({
				to: "/relics/$gameId/$relicId",
				params: { gameId: map.game, relicId: relic.id },
				search: true,
				hash: true,
				statusCode: 308,
			})
		}

		const [opengraphUrl] = await Promise.all([
			getOgImgUrl({ data: { kind: "relics", id: relic.id } }),
			context.queryClient.prefetchQuery(mdxMetaQueryOptions(relic.id, relic.content)),
			context.queryClient.prefetchQuery(mdxComponentQueryOptions(relic.id, relic.content)),
		])

		if (!(Predicate.isNotNullish(opengraphUrl) && Predicate.isTruthy(opengraphUrl)))
			throw notFound()

		const game = getGameByKey(map.game).pipe(Option.getOrThrowWith(() => notFound()))
		const { prev, next } = getAdjacentRelics(relic.id)

		const title = createSeoTitle(`${relic.title} Relic Guide`)
		const description = `Learn how to unlock the ${relic.type} ${relic.title} relic with the effect: ${relic.description}`
		const shareUrl = `${context.serverUrl}/relics/${game.id}/${relic.id}`

		return {
			title,
			description,
			serverUrl: context.serverUrl,
			opengraphUrl,
			relic: { ...encodeRelic(relic), content: relic.content },
			map: { id: map.id, title: map.title },
			game: { id: game.id, title: game.title },
			prev: Option.match(prev, { onNone: () => null, onSome: encodeRelic }),
			next: Option.match(next, { onNone: () => null, onSome: encodeRelic }),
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
				content: `${loaderData?.serverUrl}/relics/${params.gameId}/${params.relicId}`,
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
				content: `${loaderData?.serverUrl}/relics/${params.gameId}/${params.relicId}`,
			},
			{ property: "twitter:card", content: "summary_large_image" },
		],
		links: Predicate.isUndefined(loaderData)
			? []
			: [{ rel: "canonical", href: loaderData.shareUrl }],
	}),
	notFoundComponent: RelicNotFound,
	pendingComponent: RelicPending,
	component: RelicGuide,
	staleTime: Infinity,
})

function RelicGuide() {
	const { relic, map, game, prev, next, serverUrl } = Route.useLoaderData()
	const { data: meta } = useSuspenseQuery(mdxMetaQueryOptions(relic.id, relic.content))
	const { data: component } = useSuspenseQuery(mdxComponentQueryOptions(relic.id, relic.content))

	return (
		<section className="mx-auto -mt-10 md:py-12 xl:mt-0">
			<div className="flex w-full flex-col xl:flex-row-reverse">
				<TableOfContents headings={meta.headings} className="m-0 -mt-10" />
				{/* Wide enough for images to break out of the prose, like the guides. The header and links keep the narrower column. */}
				<article className="mx-auto w-full max-w-6xl min-w-0 space-y-8">
					<header className="relative mx-4 mt-16 max-w-4xl space-y-6 border-b pb-8 text-center lg:mx-auto xl:mt-0">
						<div className="mx-auto size-64 rounded-lg bg-muted dark:bg-accent/30">
							<FeaturedImage
								featuredImage={relic.image}
								alt={relic.title}
								width={256}
								height={256}
								sizes="256px"
								className="object-cover"
								preload
							/>
						</div>
						<div className="absolute -top-10 left-0 flex w-full justify-center pl-4 xl:pl-0">
							<Breadcrumbs
								links={[
									{ title: "Relics", href: "/relics" },
									{
										title: relic.title,
										href: "/relics/$gameId/$relicId",
										params: { gameId: game.id, relicId: relic.id },
									},
								]}
							/>
						</div>
						<div className="space-y-4">
							<GuideEyebrow
								game={game.title}
								map={map.title}
								state={Option.fromNullishOr(relic.state)}
								align="center"
							/>
							<h2 className="text-gradient pb-1 text-4xl font-extrabold text-balance md:text-5xl dark:dark-text-gradient">
								{relic.title}
							</h2>

							<div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-sm text-muted-foreground sm:gap-x-3">
								{/* Same order as the quest guides: the relic's facts, then the page's. */}
								<RelicTypeLabel type={relic.type} className="text-sm" />
								<Dot className="hidden sm:block" />
								<CompletionTimeDisplay timeRange={relic.estimatedTimeMins} />
								<Dot className="hidden sm:block" />
								<span className="flex items-center gap-1">
									<Calendar aria-hidden className="size-4" />
									<LastUpdatedDisplay
										lastModified={meta.lastModified}
										lastModifiedFormatted={meta.lastModifiedFormatted}
										lastModifiedRelative={meta.lastModifiedRelative}
									/>
								</span>
								<Dot className="hidden sm:block" />
								<span className="inline-flex items-center gap-1">
									<Clock aria-hidden className="size-4" />
									<span>{meta.timeToRead} min read</span>
								</span>
								<Dot className="hidden sm:block" />
								<ShareButton url={`${serverUrl}/relics/${game.id}/${relic.id}`} className="w-fit" />
							</div>
						</div>
					</header>

					<div
						id="body"
						className={cn("typeset relative w-full px-4", richStyles.body, richStyles.guide)}
					>
						<RichBlockquote>
							<b>Effect:</b> {relic.description}
						</RichBlockquote>
						<MdxContent Component={component.Component} />
					</div>
					{/* Stacked, Next comes first, as on the guides. */}
					<div className="mx-auto mt-8 flex w-full max-w-4xl flex-col-reverse items-center justify-center gap-4 px-4 sm:flex-row sm:items-stretch">
						{Predicate.isNotNullish(prev) && Predicate.isTruthy(prev) ? (
							<PrevOrNextRelicCard relic={prev} prev />
						) : null}
						{Predicate.isNotNullish(next) && Predicate.isTruthy(next) ? (
							<PrevOrNextRelicCard relic={next} />
						) : null}
					</div>
				</article>
			</div>
		</section>
	)
}

interface PrevOrNextRelicCardProps {
	relic: EncodedRelic
	prev?: boolean
}

function PrevOrNextRelicCard({ relic, prev = false }: PrevOrNextRelicCardProps) {
	// SAFETY: If we have a relic, we have a map for that relic
	// similarily, if we have a map, we have a game for that map
	const map = getMapByKey(relic.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)

	return (
		<PrevOrNextCard
			to="/relics/$gameId/$relicId"
			params={{ gameId: game.id, relicId: relic.id }}
			title={relic.title}
			description={relic.description}
			image={relic.image}
			imageAlt={`${relic.title} image`}
			state={relic.state}
			game={game.title}
			map={map.title}
			facts={
				<>
					<RelicTypeLabel type={relic.type} />
					<span className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap tabular-nums">
						<Clock aria-hidden className="size-3.5" />
						{formatEstimatedTimeMidpoint(relic.estimatedTimeMins)}
					</span>
				</>
			}
			noun="Relic"
			prev={prev}
			variant="tile"
		/>
	)
}

function RelicPending() {
	const params = Route.useParams()

	const links: Link[] = [
		{ href: "/relics", title: "Relics" },
		{
			href: `/relics/$gameId/$relicId`,
			title: capitalize(params.relicId),
			params: { gameId: params.gameId, relicId: params.relicId },
		},
	]

	return (
		<section className="mx-auto -mt-10 md:py-12 xl:mt-0">
			<div className="flex w-full flex-col xl:flex-row-reverse">
				<TableOfContentsLoader />
				<article className="mx-auto w-full max-w-6xl min-w-0 space-y-8">
					<header className="relative mx-4 mt-16 max-w-4xl space-y-6 border-b pb-8 text-center lg:mx-auto xl:mt-0">
						<div className="relative mx-auto size-64 overflow-hidden rounded-lg bg-muted dark:bg-accent/30">
							<ImageLoader className="object-cover" />
						</div>
						<div className="absolute -top-10 left-0 flex w-full justify-center pl-4 xl:pl-0">
							<Breadcrumbs links={links} />
						</div>

						<div className="space-y-4">
							{/* The eyebrow: game · map. */}
							<div className="flex h-4 items-center justify-center gap-3">
								<Skeleton className="h-3 w-24" />
								<Dot />
								<Skeleton className="h-3 w-28" />
							</div>
							<Skeleton className="mx-auto h-10 w-3/4 md:h-12 md:w-1/2" />

							<div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-sm text-muted-foreground sm:gap-x-3">
								<span className="flex items-center gap-1">
									<Calendar aria-hidden className="size-4" />
									<Skeleton className="h-4 w-36" />
								</span>
								<Dot className="hidden sm:block" />
								<span className="inline-flex items-center gap-1">
									<Clock aria-hidden className="size-4" />
									<Skeleton className="h-4 w-20" />
								</span>
								<Dot className="hidden sm:block" />
								<Skeleton className="h-4 w-20" />
								<Dot className="hidden sm:block" />
								<span className="inline-flex items-center gap-1">
									<Hourglass aria-hidden className="size-4" />
									<Skeleton className="h-4 w-36" />
								</span>
								<Dot className="hidden sm:block" />
								<span className="flex h-8 items-center gap-1 text-muted-foreground/60">
									<Link2Icon aria-hidden className="size-4" />
									Copy URL
								</span>
							</div>
						</div>
					</header>

					<div className="relative w-full px-4">
						<Skeleton className="h-[50svh] w-full" />
					</div>

					{/* Stacked, Next comes first, as on the guides. */}
					<div className="mx-auto mt-8 flex w-full max-w-4xl flex-col-reverse items-center justify-center gap-4 px-4 sm:flex-row sm:items-stretch">
						<PrevOrNextLoader type="Relic" />
					</div>
				</article>
			</div>
		</section>
	)
}

function RelicNotFound() {
	const params = Route.useParams()

	const items: Link[] = [
		{ href: "/relics", title: "Relics" },
		{
			href: "/relics",
			title: capitalize(params.gameId),
			search: { game: params.gameId },
		},
		{
			href: "/relics/$gameId/$relicId",
			title: capitalize(params.relicId),
			params: { gameId: params.gameId, relicId: params.relicId },
		},
	]

	return <NotFoundContent items={items} resource="Relic" param={params.relicId} />
}
