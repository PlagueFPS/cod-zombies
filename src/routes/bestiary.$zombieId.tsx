import type { AmmoModKey } from "@/data/ammo-mods"
import type { ZombieAttack } from "@/data/zombie-attacks"
import type { ReactNode } from "react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { cn } from "cn"
import { Array as Arr, Option, Predicate } from "effect"
import { ArrowDown } from "lucide-react"
import AmmoModTooltip from "@/components/ammo-mod-tooltip"
import { zombieFirstAppearance } from "@/components/bestiary-card"
import { Breadcrumbs, type Link } from "@/components/breadcrumbs"
import { CardImageGlow } from "@/components/card-image-glow"
import { FeaturedImage } from "@/components/featured-image"
import { Dot, GuideEyebrow } from "@/components/guide-eyebrow"
import ImageLoader from "@/components/image-loader"
import { LastUpdatedDisplay } from "@/components/last-updated-display"
import { MdxContent } from "@/components/mdx-content"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
import NotFoundContent from "@/components/not-found-content"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import PrevOrNextLoader from "@/components/prev-or-next-card-loader"
import { ShareButton } from "@/components/share-button"
import { Skeleton } from "@/components/ui/skeleton"
import { type GameKey } from "@/data/games"
import { mdxComponentQueryOptions, mdxMetaQueryOptions } from "@/data/queries"
import { getOgImgUrl } from "@/data/server-functions/content"
import { getWeakPointByKey } from "@/data/weak-points"
import { classTable } from "@/lib/class-table"
import { type EncodedZombie, encodeZombie } from "@/utils/rsc-wire"
import { capitalize, createSeoTitle } from "@/utils/shared-functions"
import richStyles from "@/rich-text.module.css"

export const Route = createFileRoute("/bestiary/$zombieId")({
	loader: async ({ params, context }) => {
		const [
			{ getGameByKey },
			{ getMapByKey },
			{ mdxComponentQueryOptions, mdxMetaQueryOptions },
			{ getAdjacentZombies, getZombieByKey, getZombieWeaknessesByGame },
			{ zombieFirstAppearance },
		] = await Promise.all([
			import("../data/games"),
			import("../data/maps"),
			import("../data/queries"),
			import("../data/zombies"),
			import("../components/bestiary-card"),
		])

		const zombie = getZombieByKey(params.zombieId).pipe(Option.getOrThrowWith(() => notFound()))

		if (zombie.state.valueOrUndefined === "Coming Soon") throw notFound()

		const [opengraphUrl] = await Promise.all([
			getOgImgUrl({ data: { kind: "zombies", id: zombie.id } }),
			context.queryClient.prefetchQuery(mdxMetaQueryOptions(zombie.id, zombie.combatStrategy)),
			context.queryClient.prefetchQuery(mdxComponentQueryOptions(zombie.id, zombie.combatStrategy)),
		])

		if (!(Predicate.isNotNullish(opengraphUrl) && Predicate.isTruthy(opengraphUrl)))
			throw notFound()

		if (Option.isNone(Arr.last(zombie.games).pipe(Option.flatMap(game => getGameByKey(game)))))
			throw notFound()

		const maps = Arr.getSomes(Arr.map(zombie.maps, key => getMapByKey(key)))

		const weaknessesIn = (game: GameKey) =>
			zombie.variants.pipe(
				Option.flatMapNullishOr(variants => variants[game]?.elementalWeakness),
				Option.getOrElse(() => zombie.elementalWeakness),
			)

		// One row per game, oldest first: the maps it's on in that game, and that game's weaknesses.
		const appearances = Arr.getSomes(
			Arr.map(Arr.dedupe([...zombie.games, ...Arr.map(maps, map => map.game)]), key =>
				getGameByKey(key).pipe(
					Option.map(game => ({
						game: { id: key, title: game.title },
						maps: Arr.map(
							Arr.filter(maps, map => map.game === key),
							map => ({ id: map.id, title: map.title }),
						),
						weaknesses: weaknessesIn(key),
					})),
				),
			),
		)

		const weaknessGroups = getZombieWeaknessesByGame(zombie)

		// The weaknesses every game agrees on, or null when they differ between games.
		const sharedWeaknesses =
			weaknessGroups.length === 1
				? Option.getOrNull(
						Option.map(Arr.head(weaknessGroups), group => ({
							weaknesses: group.weaknesses,
							game: Arr.lastNonEmpty(group.games),
						})),
					)
				: null

		const firstAppearance = zombieFirstAppearance(zombie)

		const { prev, next } = getAdjacentZombies(zombie.id)

		const title = createSeoTitle(zombie.title)
		const description = `Learn elemental weaknesses, spawn behavior, attacks, and more about the "${zombie.title}" ${zombie.type} Zombie.`
		const shareUrl = `${context.serverUrl}/bestiary/${zombie.id}`

		return {
			title,
			description,
			serverUrl: context.serverUrl,
			opengraphUrl,
			shareUrl,
			zombie: { ...encodeZombie(zombie), combatStrategy: zombie.combatStrategy },
			appearances,
			sharedWeaknesses,
			firstGame: Option.getOrThrowWith(firstAppearance.game, () => notFound()).title,
			firstMap: Option.getOrNull(Option.map(firstAppearance.map, map => map.title)),
			prev: Option.match(prev, { onNone: () => null, onSome: encodeZombie }),
			next: Option.match(next, { onNone: () => null, onSome: encodeZombie }),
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
				content: `${loaderData?.serverUrl}/bestiary/${params.zombieId}`,
			},
			{ property: "og:image", content: loaderData?.opengraphUrl },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{ property: "og:image:type", content: "image/jpeg" },
			{ property: "twitter:title", content: loaderData?.title },
			{ property: "twitter:description", content: loaderData?.description },
			{ property: "twitter:card", content: "summary_large_image" },
			{ property: "twitter:image", content: loaderData?.opengraphUrl },
			{ property: "twitter:url", content: `${loaderData?.serverUrl}/bestiary/${params.zombieId}` },
		],
		links: Predicate.isUndefined(loaderData)
			? []
			: [{ rel: "canonical", href: loaderData.shareUrl }],
	}),
	notFoundComponent: ZombieNotFound,
	pendingComponent: ZombiePending,
	component: ZombieInfo,
	staleTime: Infinity,
})

const rangeText = classTable({
	Short: "text-threat-low-foreground",
	Medium: "text-threat-medium-foreground",
	Long: "text-threat-extreme-foreground",
} satisfies Record<ZombieAttack["range"], string>)

const rangeRule = classTable({
	Short: "border-threat-low/60",
	Medium: "border-threat-medium/60",
	Long: "border-threat-extreme/60",
} satisfies Record<ZombieAttack["range"], string>)

const columnLabel = "text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"

function WeaknessList({
	weaknesses,
	game,
	spelledOut = false,
}: {
	weaknesses: readonly AmmoModKey[]
	game: GameKey
	/** The per-game rows have no column header on phones, so "None" needs its subject there. */
	spelledOut?: boolean
}) {
	if (Arr.isReadonlyArrayNonEmpty(weaknesses))
		return (
			<span className="flex flex-wrap items-center gap-x-3 gap-y-1">
				{Arr.map(weaknesses, weakness => (
					<AmmoModTooltip key={weakness} ammoModKey={weakness} game={game} />
				))}
			</span>
		)

	return (
		<span className="text-muted-foreground">
			{spelledOut ? (
				<>
					<span className="md:hidden">No elemental weaknesses</span>
					<span className="hidden md:inline">None</span>
				</>
			) : (
				"None"
			)}
		</span>
	)
}

function SectionHeading({ children }: { children: ReactNode }) {
	return <h3 className="text-xl font-bold tracking-tight">{children}</h3>
}

function ZombieInfo() {
	const { zombie, appearances, sharedWeaknesses, firstGame, firstMap, shareUrl, prev, next } =
		Route.useLoaderData()

	const { data: meta } = useSuspenseQuery(mdxMetaQueryOptions(zombie.id, zombie.combatStrategy))

	const { data: component } = useSuspenseQuery(
		mdxComponentQueryOptions(zombie.id, zombie.combatStrategy),
	)

	const weakPoints = Arr.getSomes(Arr.map(zombie.weakPoints, key => getWeakPointByKey(key)))
	const varies = sharedWeaknesses === null

	const facts: [string, ReactNode][] = [
		["Type", <ZombieTypeMeter key="type" type={zombie.type} className="text-sm" />],
		["Speed", <SpeedMeter key="speed" speed={zombie.speed} className="text-sm" />],
		[
			"Weak points",
			Arr.isArrayNonEmpty(weakPoints) ? (
				<span key="weak-points" className="font-medium text-threat-extreme-foreground">
					{Arr.join(
						Arr.map(weakPoints, weakPoint => weakPoint.title),
						" · ",
					)}
				</span>
			) : (
				<span key="weak-points" className="text-muted-foreground">
					None
				</span>
			),
		],
		[
			"Elemental weaknesses",
			sharedWeaknesses === null ? (
				<a
					key="elemental"
					href="#appearances"
					className="inline-flex items-center gap-1 font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground"
				>
					Varies by game
					<ArrowDown aria-hidden className="size-3.5" />
				</a>
			) : (
				<WeaknessList
					key="elemental"
					weaknesses={sharedWeaknesses.weaknesses}
					game={sharedWeaknesses.game}
				/>
			),
		],
	]

	const appearanceColumns = varies
		? "md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,14rem)]"
		: "md:grid-cols-[10rem_minmax(0,1fr)]"

	return (
		<article className="relative mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-10 pb-6">
			<div className="absolute inset-x-0 -top-5 z-30 flex justify-center px-6 xl:px-5">
				<Breadcrumbs
					links={[
						{ title: "Bestiary", href: "/bestiary" },
						{
							title: zombie.title,
							href: "/bestiary/$zombieId",
							params: { zombieId: zombie.id },
						},
					]}
				/>
			</div>
			<header className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
				<div className="relative">
					<CardImageGlow src={zombie.image} className="opacity-35 blur-3xl" />
					<FeaturedImage
						featuredImage={zombie.image}
						alt={`${zombie.title} image`}
						width={422}
						height={422}
						sizes="(max-width: 768px) 100vw, 422px"
						preload
						loading="eager"
						fetchPriority="high"
						className={cn(
							"relative z-20 aspect-square w-full rounded-lg object-cover object-top shadow-lg dark:shadow-none",
							{ "object-center": zombie.id === "dread-skull" },
						)}
					/>
				</div>
				<div className="flex flex-col gap-3">
					<GuideEyebrow
						game={firstGame}
						map={firstMap ?? undefined}
						state={Option.fromNullishOr(zombie.state)}
					/>
					<h2 className="text-gradient pb-1 text-4xl font-extrabold md:text-5xl dark:dark-text-gradient">
						{zombie.title}
					</h2>
					<p className="text-pretty text-muted-foreground">{zombie.description}</p>
					<div className="mt-1 flex items-start justify-between gap-4 text-sm text-muted-foreground md:items-center">
						<div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
							<LastUpdatedDisplay
								lastModified={meta.lastModified}
								lastModifiedFormatted={meta.lastModifiedFormatted}
								lastModifiedRelative={meta.lastModifiedRelative}
							/>
							<Dot className="hidden sm:block" />
							<span>{meta.timeToRead} min read</span>
						</div>
						<ShareButton url={shareUrl} className="-my-1.5 w-fit" />
					</div>
					<dl className="mt-4 divide-y divide-foreground/10 border-t border-foreground/10 text-sm">
						{Arr.map(facts, ([label, value]) => (
							<div
								key={label}
								className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-baseline gap-4 py-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]"
							>
								<dt className="text-muted-foreground">{label}</dt>
								<dd className="min-w-0">{value}</dd>
							</div>
						))}
					</dl>
				</div>
			</header>
			<div className="flex flex-col gap-12 border-t border-foreground/10 pt-10">
				<section id="appearances" className="flex scroll-mt-24 flex-col gap-3">
					<SectionHeading>Appearances</SectionHeading>
					<div className="flex flex-col text-sm">
						<div
							className={cn(
								"hidden gap-6 border-b border-foreground/10 pb-2 md:grid",
								appearanceColumns,
							)}
						>
							<span className={columnLabel}>Game</span>
							<span className={columnLabel}>Maps</span>
							{varies && <span className={columnLabel}>Elemental weaknesses</span>}
						</div>
						<ul className="divide-y divide-foreground/10">
							{Arr.map(appearances, row => (
								<li
									key={row.game.id}
									className={cn("grid gap-1.5 py-3 md:items-baseline md:gap-6", appearanceColumns)}
								>
									<span className="font-semibold text-brand-700 dark:text-brand-500">
										{row.game.title}
									</span>
									{/* Phones have no column labels, so a game without maps skips the cell instead of showing a bare dash. */}
									{Arr.isArrayNonEmpty(row.maps) ? (
										<span className="font-medium text-map-label">
											{Arr.join(
												Arr.map(row.maps, map => map.title),
												" · ",
											)}
										</span>
									) : (
										<span className="hidden text-muted-foreground md:inline">—</span>
									)}
									{varies && (
										<WeaknessList weaknesses={row.weaknesses} game={row.game.id} spelledOut />
									)}
								</li>
							))}
						</ul>
					</div>
				</section>
				<div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
					<div className="flex flex-col gap-10">
						<section className="flex flex-col gap-3">
							<SectionHeading>Spawn behavior</SectionHeading>
							<p className="text-sm text-muted-foreground">{zombie.spawnBehavior}</p>
						</section>
						<section className="flex flex-col gap-3">
							<SectionHeading>Attacks</SectionHeading>
							{Arr.isArrayNonEmpty(zombie.attacks) ? (
								<ul className="flex flex-col gap-4">
									{Arr.map(zombie.attacks, attack => (
										<li
											key={attack.id}
											className={cn("flex flex-col gap-1 border-l-2 pl-4", rangeRule[attack.range])}
										>
											<div className="flex items-baseline justify-between gap-4">
												<h4 className={cn("font-semibold", rangeText[attack.range])}>
													{attack.title}
												</h4>
												<span
													className={cn(
														"shrink-0 text-[11px] font-semibold tracking-[0.08em] uppercase",
														rangeText[attack.range],
													)}
												>
													{attack.range} range
												</span>
											</div>
											<p className="text-sm text-muted-foreground">{attack.description}</p>
										</li>
									))}
								</ul>
							) : (
								<p className="text-sm text-muted-foreground">This enemy has no attacks.</p>
							)}
						</section>
					</div>
					<section className="flex flex-col gap-3">
						<SectionHeading>Combat strategy</SectionHeading>
						<div
							className={cn(
								"typeset text-sm text-foreground dark:text-foreground/80",
								richStyles.body,
							)}
						>
							<MdxContent Component={component.Component} />
						</div>
					</section>
				</div>
			</div>
			<section className="mt-4 flex w-full flex-row items-center justify-center">
				<div className="mx-auto flex w-full flex-col items-center justify-center gap-4 lg:flex-row lg:items-stretch">
					{Predicate.isNotNullish(prev) && Predicate.isTruthy(prev) ? (
						<PrevOrNextZombieCard zombie={prev} prev />
					) : null}
					{Predicate.isNotNullish(next) && Predicate.isTruthy(next) ? (
						<PrevOrNextZombieCard zombie={next} />
					) : null}
				</div>
			</section>
		</article>
	)
}

interface PrevOrNextZombieCardProps {
	zombie: EncodedZombie
	prev?: boolean
}

function PrevOrNextZombieCard({ zombie, prev }: PrevOrNextZombieCardProps) {
	const { game, map } = zombieFirstAppearance(zombie)

	return (
		<PrevOrNextCard
			to="/bestiary/$zombieId"
			params={{ zombieId: zombie.id }}
			title={zombie.title}
			description={zombie.description}
			image={zombie.image}
			imageAlt={`${zombie.title} image`}
			state={zombie.state}
			game={Option.match(game, { onNone: () => "", onSome: g => g.title })}
			map={Option.getOrUndefined(Option.map(map, m => m.title))}
			facts={
				<>
					<ZombieTypeMeter type={zombie.type} />
					<SpeedMeter speed={zombie.speed} />
				</>
			}
			noun="Zombie"
			prev={prev}
			variant="portrait"
		/>
	)
}

function ZombiePending() {
	const params = Route.useParams()

	const links: Link[] = [
		{ href: "/bestiary", title: "Bestiary" },
		{
			href: `/bestiary/$zombieId`,
			title: capitalize(params.zombieId),
			params: { zombieId: params.zombieId },
		},
	]

	return (
		<article className="relative mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-10 pb-6">
			<div className="absolute inset-x-0 -top-5 z-30 flex justify-center px-6 xl:px-5">
				<Breadcrumbs links={links} />
			</div>
			<header className="grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
				<ImageLoader className="static aspect-square h-auto w-full rounded-lg border" />
				<div className="flex flex-col gap-3">
					<Skeleton className="h-4 w-48" />
					<Skeleton className="h-10 w-2/3 md:h-12" />
					<div className="flex flex-col gap-2">
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-5 w-1/2" />
					</div>
					<Skeleton className="mt-1 h-5 w-56" />
					<div className="mt-4 divide-y divide-foreground/10 border-t border-foreground/10">
						{Arr.map(["Type", "Speed", "Weak points", "Elemental weaknesses"], label => (
							<div
								key={label}
								className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-4 py-3 text-sm sm:grid-cols-[9.5rem_minmax(0,1fr)]"
							>
								<span className="text-muted-foreground">{label}</span>
								<Skeleton className="h-4 w-24" />
							</div>
						))}
					</div>
				</div>
			</header>
			<div className="flex flex-col gap-12 border-t border-foreground/10 pt-10">
				<section className="flex flex-col gap-3">
					<SectionHeading>Appearances</SectionHeading>
					<div className="divide-y divide-foreground/10">
						{Arr.map(Arr.range(1, 2), row => (
							<div key={row} className="flex flex-col gap-2 py-3 md:flex-row md:gap-6">
								<Skeleton className="h-4 w-32" />
								<Skeleton className="h-4 w-56" />
							</div>
						))}
					</div>
				</section>
				<div className="grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
					<div className="flex flex-col gap-10">
						<section className="flex flex-col gap-3">
							<SectionHeading>Spawn behavior</SectionHeading>
							<div className="flex flex-col gap-2">
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-full" />
								<Skeleton className="h-4 w-1/2" />
							</div>
						</section>
						<section className="flex flex-col gap-3">
							<SectionHeading>Attacks</SectionHeading>
							<div className="flex flex-col gap-4">
								{Arr.map(Arr.range(1, 3), num => (
									<div key={num} className="flex flex-col gap-2 border-l-2 pl-4">
										<Skeleton className="h-5 w-36" />
										<Skeleton className="h-4 w-full" />
									</div>
								))}
							</div>
						</section>
					</div>
					<section className="flex flex-col gap-3">
						<SectionHeading>Combat strategy</SectionHeading>
						<div className="flex flex-col gap-2">
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-full" />
							<Skeleton className="h-4 w-1/2" />
						</div>
					</section>
				</div>
			</div>
			<section className="mt-4 flex w-full flex-row items-center justify-center">
				<div className="mx-auto flex w-full flex-col items-center justify-center gap-4 lg:flex-row lg:items-stretch">
					<PrevOrNextLoader type="Zombie" />
				</div>
			</section>
		</article>
	)
}

function ZombieNotFound() {
	const params = Route.useParams()

	const items: Link[] = [
		{ href: "/bestiary", title: "Bestiary" },
		{
			href: "/bestiary/$zombieId",
			title: capitalize(params.zombieId),
			params: { zombieId: params.zombieId },
		},
	]

	return <NotFoundContent items={items} resource="Zombie" param={params.zombieId} />
}
