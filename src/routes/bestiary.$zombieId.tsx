import type { AmmoModKey } from "@/data/ammo-mods"
import type { ZombieAttack } from "@/data/zombie-attacks"
import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { cn } from "cn"
import { Array as Arr, Option, Predicate, String as Str } from "effect"
import { ArrowDown, ChevronDown } from "lucide-react"
import { Fragment, type ReactNode, useEffect, useState } from "react"
import AmmoModTooltip from "@/components/ammo-mod-tooltip"
import { zombieFirstAppearance } from "@/components/bestiary-card"
import { Breadcrumbs, type Link } from "@/components/breadcrumbs"
import { CardImageGlow } from "@/components/card-image-glow"
import { FeaturedImage } from "@/components/featured-image"
import { GuideEyebrow } from "@/components/guide-eyebrow"
import ImageLoader from "@/components/image-loader"
import { LastUpdatedDisplay } from "@/components/last-updated-display"
import { MdxContent } from "@/components/mdx-content"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
import NotFoundContent from "@/components/not-found-content"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import PrevOrNextLoader from "@/components/prev-or-next-card-loader"
import { ShareButton } from "@/components/share-button"
import { Skeleton } from "@/components/ui/skeleton"
import { type GameKey, getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { mdxComponentQueryOptions, mdxMetaQueryOptions } from "@/data/queries"
import { getOgImgUrl } from "@/data/server-functions/content"
import { getWeakPointByKey } from "@/data/weak-points"
import { getZombieByKey, type Zombie } from "@/data/zombies"
import { classTable } from "@/lib/class-table"
import { type EncodedZombie, encodeZombie } from "@/utils/rsc-wire"
import { capitalize, createSeoTitle, sortDates } from "@/utils/shared-functions"
import richStyles from "@/rich-text.module.css"

/** One row per game, newest first: the maps the enemy is on in that game, and that game's weaknesses. */
function getAppearances(zombie: Zombie) {
	const maps = Arr.getSomes(Arr.map(zombie.maps, key => getMapByKey(key)))

	const weaknessesIn = (game: GameKey) =>
		zombie.variants.pipe(
			Option.flatMapNullishOr(variants => variants[game]?.elementalWeakness),
			Option.getOrElse(() => zombie.elementalWeakness),
		)

	const rows = Arr.getSomes(
		Arr.map(Arr.dedupe([...zombie.games, ...Arr.map(maps, map => map.game)]), key =>
			getGameByKey(key).pipe(
				Option.map(game => ({
					game: { id: key, title: game.title, releaseDate: game.releaseDate },
					maps: Arr.map(
						Arr.filter(maps, map => map.game === key),
						map => ({ id: map.id, title: map.title }),
					),
					weaknesses: weaknessesIn(key),
				})),
			),
		),
	)

	return [...rows].sort((a, b) => sortDates(b.game.releaseDate, a.game.releaseDate))
}

/**
 * One game and at most one map is exactly what the eyebrow above the title already says, so the
 * section would only repeat it.
 */
const showsAppearances = (rows: ReadonlyArray<{ readonly maps: ReadonlyArray<unknown> }>) =>
	rows.length > 1 || Arr.some(rows, row => row.maps.length > 1)

/** The newest games shown before the rest fold away. */
const VISIBLE_APPEARANCES = 4

/** Folds only when it hides at least two rows: a button to reveal one row costs as much as the row. */
const foldsAppearances = (count: number) => count - VISIBLE_APPEARANCES >= 2

export const Route = createFileRoute("/bestiary/$zombieId")({
	loader: async ({ params, context }) => {
		const [
			{ mdxComponentQueryOptions, mdxMetaQueryOptions },
			{ getAdjacentZombies, getZombieWeaknessesByGame },
			{ zombieFirstAppearance },
		] = await Promise.all([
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

		const appearances = getAppearances(zombie)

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

function WeaknessList({
	weaknesses,
	game,
	className,
}: {
	weaknesses: readonly AmmoModKey[]
	game: GameKey
	className?: string
}) {
	if (Arr.isReadonlyArrayNonEmpty(weaknesses))
		return (
			<span className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
				{Arr.map(weaknesses, weakness => (
					<AmmoModTooltip key={weakness} ammoModKey={weakness} game={game} />
				))}
			</span>
		)

	return <span className="text-muted-foreground">None</span>
}

type AppearanceRow = ReturnType<typeof getAppearances>[number]

/**
 * A timeline, newest game first: the year it released, a dot on the rail, the game with its
 * weaknesses when they differ between games, and its maps. Phones drop the maps under the game; the
 * rest of the row keeps its shape at every width.
 */
function AppearancesSection({
	rows,
	varies,
	open,
	onOpenChange,
}: {
	rows: ReadonlyArray<AppearanceRow>
	varies: boolean
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const folds = foldsAppearances(rows.length)
	const shown = folds ? rows.slice(0, VISIBLE_APPEARANCES) : rows
	const rest = folds ? rows.slice(VISIBLE_APPEARANCES) : []

	// A link to #appearances arrives with the list open, from another page or this one.
	useEffect(() => {
		const openOnHash = () => {
			if (window.location.hash === "#appearances") onOpenChange(true)
		}

		openOnHash()
		window.addEventListener("hashchange", openOnHash)

		return () => window.removeEventListener("hashchange", openOnHash)
	}, [onOpenChange])

	// React only renders `hidden` as a boolean, so the server sends plain `hidden` and this upgrades it
	// to `until-found` once mounted: find-in-page can then reach a folded map and unfold the list.
	const foldedRef = (node: HTMLDivElement | null) => {
		if (node === null || open) return
		node.setAttribute("hidden", "until-found")
		const reveal = () => onOpenChange(true)
		node.addEventListener("beforematch", reveal)

		return () => node.removeEventListener("beforematch", reveal)
	}

	return (
		<section id="appearances" className="flex scroll-mt-24 flex-col gap-4">
			<SectionHeading>Appearances</SectionHeading>
			<div className="flex flex-col text-sm">
				<ol>
					{Arr.map(shown, (row, index) => (
						<AppearanceItem
							key={row.game.id}
							row={row}
							varies={varies}
							first={index === 0}
							// While folded, the rail stops at the last dot shown.
							end={index === shown.length - 1 && (!folds || !open)}
							last={!folds && index === shown.length - 1}
						/>
					))}
				</ol>
				{folds && (
					<>
						{/* No padding of its own, so it takes no space while folded. */}
						<div id="appearances-rest" ref={foldedRef} hidden={!open}>
							<ol>
								{Arr.map(rest, (row, index) => (
									<AppearanceItem
										key={row.game.id}
										row={row}
										varies={varies}
										first={false}
										end={index === rest.length - 1}
										last={false}
									/>
								))}
							</ol>
						</div>
						<div className="flex justify-center border-t border-foreground/10 pt-3">
							<button
								type="button"
								aria-expanded={open}
								aria-controls="appearances-rest"
								onClick={() => onOpenChange(!open)}
								className="flex cursor-pointer items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground"
							>
								{open ? "Show fewer games" : `Show all ${rows.length} games`}
								<ChevronDown
									aria-hidden
									className={cn("size-4 transition-transform", open && "rotate-180")}
								/>
							</button>
						</div>
					</>
				)}
			</div>
		</section>
	)
}

/**
 * One game on the timeline. `first` starts the rail at its dot, `end` stops it there, and `last`
 * drops the space below, which only the end of the whole list needs gone.
 */
function AppearanceItem({
	row,
	varies,
	first,
	end,
	last,
}: {
	row: AppearanceRow
	varies: boolean
	first: boolean
	end: boolean
	last: boolean
}) {
	const year = Str.slice(0, 4)(row.game.releaseDate)

	// The cells carry the gap below the row, so the rail, which stretches with them, runs through it.
	const gap = last ? undefined : "pb-4"

	const weaknesses = varies && (
		<span className="md:order-3 md:justify-self-end">
			<span className="sr-only">Weaknesses: </span>
			<WeaknessList weaknesses={row.weaknesses} game={row.game.id} className="md:justify-end" />
		</span>
	)

	return (
		<li className="grid grid-cols-[2.75rem_0.75rem_minmax(0,1fr)] gap-x-3">
			<time
				dateTime={year}
				className={cn("pt-0.5 text-xs text-muted-foreground tabular-nums", gap)}
			>
				{year}
			</time>
			<span
				aria-hidden
				className={cn(
					"relative",
					// The rail, from the dot when it's the first, to the dot when it's the end.
					"before:absolute before:left-[5.5px] before:w-px before:bg-foreground/15",
					first ? "before:top-2" : "before:top-0",
					end ? "before:h-2" : "before:bottom-0",
					first && end && "before:hidden",
					// The dot, hollow so the rail reads as passing behind it.
					"after:absolute after:top-1 after:left-0 after:size-3 after:rounded-full after:border-[1.5px] after:border-brand-700 after:bg-background dark:after:border-brand-500",
				)}
			/>
			<div
				className={cn(
					"flex min-w-0 flex-col gap-1 md:grid md:items-baseline md:gap-x-6",
					// Weaknesses take what they need up to 16rem, then wrap, so a long list can't crowd the maps.
					varies
						? "md:grid-cols-[11rem_minmax(0,1fr)_fit-content(16rem)]"
						: "md:grid-cols-[11rem_minmax(0,1fr)]",
					gap,
				)}
			>
				<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 md:contents">
					<span className="font-semibold text-brand-700 dark:text-brand-500">{row.game.title}</span>
					{weaknesses}
				</div>
				<span className="text-muted-foreground">
					<span className="sr-only">Maps: </span>
					{Arr.isArrayNonEmpty(row.maps) ? <MapNames maps={row.maps} /> : "—"}
				</span>
			</div>
		</li>
	)
}

/**
 * Each name wraps as a unit, so a line breaks between maps rather than inside one, unless a single
 * name is wider than the line. The dot rides at the end of the name before it, so no line starts
 * with one.
 */
function MapNames({
	maps,
}: {
	maps: ReadonlyArray<{ readonly id: string; readonly title: string }>
}) {
	return (
		<span>
			{Arr.map(maps, (map, index) => (
				<Fragment key={map.id}>
					{index > 0 && " "}
					<span className="inline-block max-w-full after:ml-1.5 after:text-foreground/35 after:content-['·'] last:after:content-none">
						{map.title}
					</span>
				</Fragment>
			))}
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

	// Lifted here so the "Varies by game" link can unfold the list it points at.
	const [appearancesOpen, setAppearancesOpen] = useState(false)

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
			"Weaknesses",
			sharedWeaknesses === null ? (
				<a
					key="elemental"
					href="#appearances"
					onClick={() => setAppearancesOpen(true)}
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
							"relative z-20 aspect-square w-full rounded-lg object-cover shadow-lg dark:shadow-none",
							zombie.imagePosition === "center" ? "object-center" : "object-top",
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
						<LastUpdatedDisplay
							lastModified={meta.lastModified}
							lastModifiedFormatted={meta.lastModifiedFormatted}
							lastModifiedRelative={meta.lastModifiedRelative}
						/>
						<ShareButton url={shareUrl} className="-my-1.5 w-fit" />
					</div>
					<dl className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10 text-sm md:border-b-0">
						{Arr.map(facts, ([label, value]) => (
							<div
								key={label}
								className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-4 py-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]"
							>
								<dt className="text-muted-foreground">{label}</dt>
								<dd className="min-w-0">{value}</dd>
							</div>
						))}
					</dl>
				</div>
			</header>
			{/*
			 * Stacked on phones, the facts end the header, so their own bottom rule divides it from the body.
			 * A separate rule would leave an empty band below the last fact that reads like a missing row.
			 */}
			<div className="flex flex-col gap-12 border-foreground/10 md:border-t md:pt-10">
				{showsAppearances(appearances) && (
					<AppearancesSection
						rows={appearances}
						varies={varies}
						open={appearancesOpen}
						onOpenChange={setAppearancesOpen}
					/>
				)}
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
				{/* Stacked, Next comes first, as on the guides. */}
				<div className="mx-auto flex w-full flex-col-reverse items-center justify-center gap-4 lg:flex-row lg:items-stretch">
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
			imagePosition={zombie.imagePosition}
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

	// The zombie data ships with this route, so the placeholder can match the page it stands in for:
	// no Appearances section where the page has none, and as many rows as the page will show.
	const appearanceCount = getZombieByKey(params.zombieId).pipe(
		Option.map(getAppearances),
		Option.filter(showsAppearances),
		Option.map(rows => rows.length),
	)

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
					<div className="mt-4 divide-y divide-foreground/10 border-y border-foreground/10 md:border-b-0">
						{Arr.map(["Type", "Speed", "Weak points", "Weaknesses"], label => (
							<div
								key={label}
								className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 py-3 text-sm sm:grid-cols-[9.5rem_minmax(0,1fr)]"
							>
								<span className="text-muted-foreground">{label}</span>
								<Skeleton className="h-4 w-24" />
							</div>
						))}
					</div>
				</div>
			</header>
			<div className="flex flex-col gap-12 border-foreground/10 md:border-t md:pt-10">
				{Option.match(appearanceCount, {
					onNone: () => null,
					onSome: count => (
						<section className="flex flex-col gap-4">
							<SectionHeading>Appearances</SectionHeading>
							<div className="flex flex-col">
								{Arr.map(
									Arr.range(1, foldsAppearances(count) ? VISIBLE_APPEARANCES : count),
									row => (
										<div
											key={row}
											className="grid grid-cols-[2.75rem_0.75rem_minmax(0,1fr)] gap-x-3 pb-4"
										>
											<Skeleton className="mt-0.5 h-3 w-8" />
											<Skeleton className="mt-1 size-3 rounded-full" />
											<div className="flex flex-col gap-2 md:flex-row md:gap-6">
												<Skeleton className="h-4 w-32 md:w-44" />
												<Skeleton className="h-4 w-56" />
											</div>
										</div>
									),
								)}
								{foldsAppearances(count) && (
									<div className="flex justify-center border-t border-foreground/10 pt-3">
										<Skeleton className="h-4 w-36" />
									</div>
								)}
							</div>
						</section>
					),
				})}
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
				{/* Stacked, Next comes first, as on the guides. */}
				<div className="mx-auto flex w-full flex-col-reverse items-center justify-center gap-4 lg:flex-row lg:items-stretch">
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
