import type { GameKey } from "@/data/games"
import type { ZombieAttack } from "@/data/zombie-attacks"
import type { Guide } from "@/guides/guide"
import type { TipViews } from "@/guides/tips"
import type { Drawn, Slot } from "@/types/view"
import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import {
	Array as Arr,
	Effect,
	Option,
	Predicate,
	Queue,
	Schema,
	Stream,
	String as Str,
} from "effect"
import { Subscription, UiSchema } from "effect/ui"
import { Html, Markdown } from "effect/ui/html"
import { Collapsible } from "effect/ui/kit"
import { ArrowDown, ChevronDown } from "lucide"
import { zombieFirstAppearance } from "@/components/bestiary-card"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CardImageGlow } from "@/components/card-image-glow"
import { FeaturedImage } from "@/components/featured-image"
import { GuideEyebrow } from "@/components/guide-eyebrow"
import { Icon } from "@/components/icon"
import { LastUpdated } from "@/components/last-updated"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import { ShareButton } from "@/components/share-button"
import { collapsiblePanelClass } from "@/components/ui/collapsible"
import { getWeakPointByKey } from "@/data/weak-points"
import {
	findZombie,
	getAdjacentZombies,
	getZombieWeaknessesByGame,
	type Zombie,
} from "@/data/zombies"
import { tipKey } from "@/guides/guide"
import { guides } from "@/guides/guide-query"
import { inlineIslands } from "@/guides/inline-islands"
import { proseViews } from "@/guides/prose"
import { WithTips } from "@/guides/tips"
import { classTable } from "@/lib/class-table"
import { pageHead } from "@/page-head"
import { guidePage } from "@/pages/guide-page"
import {
	type Appearance,
	appearancesOf,
	foldsAppearances,
	showsAppearances,
	VISIBLE_APPEARANCES,
} from "@/pages/zombie-appearances"
import { AppRoute } from "@/routes"
import { SITE_ORIGIN } from "@/utils/constants"
import { opengraphImagePath } from "@/utils/opengraph-image-url"
import richStyles from "@/rich-text.module.css"

const pathOf = (zombie: Zombie) => AppRoute.Zombie.href({ params: { zombieId: zombie.id } })

const APPEARANCES = "appearances"

const Message = UiSchema.TaggedEnum({
	ToggledAppearances: { isUnfolded: Schema.Boolean },
})

type Message = typeof Message.Type

/** Tells when the address asks for the appearances, on arrival or later. */
const linkedToAppearances = Subscription.make(
	"linkedToAppearances",
	Stream.callback<Message>(queue =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const controller = new AbortController()

				const check = () => {
					if (window.location.hash === `#${APPEARANCES}`)
						Queue.offerUnsafe(queue, Message.ToggledAppearances({ isUnfolded: true }))
				}

				window.addEventListener("hashchange", check, { signal: controller.signal })
				check()

				return controller
			}),
			controller => Effect.sync(() => controller.abort()),
		),
	),
)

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

const SectionHeading = <M>(h: HtmlTypes.H<M>, title: string) =>
	h.h2.class("text-xl font-bold tracking-tight").children(title)

interface WeaknessListOptions<M> {
	readonly weaknesses: Appearance["weaknesses"]
	readonly game: GameKey
	readonly Tip: TipViews<M>["Tip"]
	/** Where on the page the list is, as one item can be named in several places. */
	readonly place: string
	readonly class?: string
}

const WeaknessList = <M>(
	h: HtmlTypes.H<M>,
	{ weaknesses, game, Tip, place, class: className }: WeaknessListOptions<M>,
) =>
	Arr.isReadonlyArrayNonEmpty(weaknesses)
		? h.span
				.class(cn("flex flex-wrap items-center gap-x-3 gap-y-1", className))
				.children(...Arr.map(weaknesses, id => Tip(tipKey("AmmoMod", id, game), place)))
		: h.span.class("text-muted-foreground").children("None")

/**
 * Each name wraps as a unit, so a line breaks between maps rather than inside one, unless a single
 * name is wider than the line. The dot rides at the end of the name before it, so no line starts
 * with one.
 */
const MapNames = <M>(h: HtmlTypes.H<M>, maps: Appearance["maps"]) =>
	h.span.children(
		...Arr.flatMap(maps, (map, index) => [
			index > 0 && " ",
			h.span
				.class(
					"inline-block max-w-full after:ml-1.5 after:text-foreground/35 after:content-['·'] last:after:content-none",
				)
				.children(map.title),
		]),
	)

interface AppearanceItemOptions<M> {
	readonly appearance: Appearance
	/** Whether the weaknesses differ between games, so each row names its own. */
	readonly varies: boolean
	readonly Tip: TipViews<M>["Tip"]
	/** Starts the rail at the dot. */
	readonly first: boolean
	/** Stops the rail at the dot. */
	readonly end: boolean
	/** Drops the space below, which only the end of the whole list needs gone. */
	readonly last: boolean
}

const AppearanceItem = <M>(
	h: HtmlTypes.H<M>,
	{ appearance, varies, Tip, first, end, last }: AppearanceItemOptions<M>,
) => {
	const year = Str.slice(0, 4)(appearance.game.releaseDate)

	// The cells carry the gap below the row, so the rail, which stretches with them, runs through it.
	const gap = last ? undefined : "pb-4"

	const weaknesses =
		varies &&
		h.span.class("md:order-3 md:justify-self-end").children(
			h.span.class("sr-only").children("Weaknesses: "),
			WeaknessList(h, {
				weaknesses: appearance.weaknesses,
				game: appearance.game.id,
				Tip,
				place: "appearances",
				class: "md:justify-end",
			}),
		)

	return h.li
		.key(appearance.game.id)
		.class("grid grid-cols-[2.75rem_0.75rem_minmax(0,1fr)] gap-x-3")
		.children(
			h.time
				.attr("datetime", year)
				.class(cn("pt-0.5 text-xs text-muted-foreground tabular-nums", gap))
				.children(year),
			h.span.attr("aria-hidden", "true").class(
				cn(
					"relative",
					// The rail, from the dot when it's the first, to the dot when it's the end.
					"before:absolute before:left-[5.5px] before:w-px before:bg-foreground/15",
					first ? "before:top-2" : "before:top-0",
					end ? "before:h-2" : "before:bottom-0",
					first && end && "before:hidden",
					// The dot, hollow so the rail reads as passing behind it.
					"after:absolute after:top-1 after:left-0 after:size-3 after:rounded-full after:border-[1.5px] after:border-brand-700 after:bg-background dark:after:border-brand-500",
				),
			),
			h.div
				.class(
					cn(
						"flex min-w-0 flex-col gap-1 md:grid md:items-baseline md:gap-x-6",
						// Weaknesses take what they need up to 16rem, then wrap, so a long list can't crowd the maps.
						varies
							? "md:grid-cols-[11rem_minmax(0,1fr)_fit-content(16rem)]"
							: "md:grid-cols-[11rem_minmax(0,1fr)]",
						gap,
					),
				)
				.children(
					h.div
						.class("flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 md:contents")
						.children(
							h.span
								.class("font-semibold text-brand-700 dark:text-brand-500")
								.children(appearance.game.title),
							weaknesses,
						),
					h.span
						.class("text-muted-foreground")
						.children(
							h.span.class("sr-only").children("Maps: "),
							Arr.isReadonlyArrayNonEmpty(appearance.maps) ? MapNames(h, appearance.maps) : "—",
						),
				),
		)
}

interface AppearancesSectionOptions {
	readonly appearances: ReadonlyArray<Appearance>
	readonly varies: boolean
	readonly isUnfolded: boolean
	readonly Tip: TipViews<Message>["Tip"]
}

/** A timeline, newest game first. Phones drop the maps under the game. */
const AppearancesSection = (
	h: HtmlTypes.H<Message>,
	{ appearances, varies, isUnfolded, Tip }: AppearancesSectionOptions,
) => {
	const folds = foldsAppearances(appearances.length)
	const [shown, rest] = Arr.splitAt(appearances, folds ? VISIBLE_APPEARANCES : appearances.length)

	return h.section
		.id(APPEARANCES)
		.class("flex scroll-mt-24 flex-col gap-4")
		.children(
			SectionHeading(h, "Appearances"),
			Collapsible(h, {
				// Find-in-page can still reach a folded map, which unfolds the list.
				props: { open: isUnfolded, hiddenUntilFound: true },
				onEmit: {
					Toggled: ({ open }) => Message.ToggledAppearances({ isUnfolded: open }),
					Settled: () => undefined,
				},
				view: collapsible =>
					h.div.class("flex flex-col text-sm").children(
						h.ol.children(
							...Arr.map(shown, (appearance, index) =>
								AppearanceItem(h, {
									appearance,
									varies,
									Tip,
									first: index === 0,
									// While folded, the rail stops at the last dot shown.
									end: index === shown.length - 1 && (!folds || !collapsible.mounted),
									last: !folds && index === shown.length - 1,
								}),
							),
						),
						// No padding of its own, so it takes no space while folded.
						folds &&
							collapsible.panel(h.div.class(collapsiblePanelClass))?.children(
								h.ol.children(
									...Arr.map(rest, (appearance, index) =>
										AppearanceItem(h, {
											appearance,
											varies,
											Tip,
											first: false,
											end: index === rest.length - 1,
											last: false,
										}),
									),
								),
							),
						folds &&
							h.div
								.class("flex justify-center border-t border-foreground/10 pt-3")
								.children(
									collapsible
										.trigger(
											h.button.class(
												"flex cursor-pointer items-center gap-1 font-medium text-muted-foreground transition-colors hover:text-foreground",
											),
										)
										.children(
											isUnfolded ? "Show fewer games" : `Show all ${appearances.length} games`,
											Icon(
												h,
												ChevronDown,
												cn(
													"size-4 transition-transform duration-200 ease-out motion-reduce:transition-none",
													isUnfolded && "rotate-180",
												),
											),
										),
								),
					),
			}),
		)
}

const AttackItem = <M>(h: HtmlTypes.H<M>, attack: ZombieAttack) =>
	h.li
		.class(cn("flex flex-col gap-1 border-l-2 pl-4", rangeRule[attack.range]))
		.children(
			h.div
				.class("flex items-baseline justify-between gap-4")
				.children(
					h.h3.class(cn("font-semibold", rangeText[attack.range])).children(attack.title),
					h.span
						.class(
							cn(
								"shrink-0 text-[11px] font-semibold tracking-[0.08em] uppercase",
								rangeText[attack.range],
							),
						)
						.children(`${attack.range} range`),
				),
			h.p.class("text-sm text-muted-foreground").children(attack.description),
		)

const NeighborCard = <M>(h: HtmlTypes.H<M>, zombie: Zombie, direction: "previous" | "next") => {
	const { game, map } = zombieFirstAppearance(zombie)

	return PrevOrNextCard(h, {
		href: pathOf(zombie),
		title: zombie.title,
		description: zombie.description,
		image: zombie.image,
		imagePosition: zombie.imagePosition,
		imageAlt: `${zombie.title} image`,
		state: zombie.state,
		game: Option.match(game, { onNone: () => "", onSome: ({ title }) => title }),
		map: Option.getOrUndefined(Option.map(map, ({ title }) => title)),
		facts: [ZombieTypeMeter(h, { type: zombie.type }), SpeedMeter(h, { speed: zombie.speed })],
		noun: "Zombie",
		direction,
		variant: "portrait",
	})
}

interface PartOptions {
	readonly zombie: Zombie
	readonly guide: Guide
	readonly Tip: TipViews<Message>["Tip"]
}

const variesByGame = (zombie: Zombie) => getZombieWeaknessesByGame(zombie).length > 1

const Header = (h: HtmlTypes.H<Message>, { zombie, guide, Tip }: PartOptions) => {
	const first = zombieFirstAppearance(zombie)
	const weaknessGroups = getZombieWeaknessesByGame(zombie)
	const weakPoints = Arr.getSomes(Arr.map(zombie.weakPoints, getWeakPointByKey))

	const facts: ReadonlyArray<readonly [label: string, value: Slot<Message>]> = [
		["Type", ZombieTypeMeter(h, { type: zombie.type, class: "text-sm" })],
		["Speed", SpeedMeter(h, { speed: zombie.speed, class: "text-sm" })],
		[
			"Weak points",
			Arr.isArrayNonEmpty(weakPoints)
				? h.span.class("font-medium text-threat-extreme-foreground").children(
						Arr.join(
							Arr.map(weakPoints, ({ title }) => title),
							" · ",
						),
					)
				: h.span.class("text-muted-foreground").children("None"),
		],
		[
			"Weaknesses",
			variesByGame(zombie)
				? h.a
						.attr("href", `#${APPEARANCES}`)
						.on("click", Message.ToggledAppearances({ isUnfolded: true }))
						.class(
							"inline-flex items-center gap-1 font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground",
						)
						.children("Varies by game", Icon(h, ArrowDown, "size-3.5"))
				: Arr.map(weaknessGroups, ({ weaknesses, games }) =>
						WeaknessList(h, {
							weaknesses,
							game: Arr.lastNonEmpty(games),
							Tip,
							place: "facts",
						}),
					)[0],
		],
	]

	return h.header
		.class("grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start")
		.children(
			h.div.class("relative").children(
				CardImageGlow(h, { src: zombie.image, class: "opacity-35 blur-3xl" }),
				FeaturedImage(h, {
					image: zombie.image,
					alt: `${zombie.title} image`,
					width: 422,
					height: 422,
					sizes: "(max-width: 768px) 100vw, 422px",
					loading: "eager",
					fetchPriority: "high",
					class: cn(
						"relative z-20 aspect-square w-full rounded-lg object-cover shadow-lg dark:shadow-none",
						zombie.imagePosition === "center" ? "object-center" : "object-top",
					),
				}),
			),
			h.div.class("flex flex-col gap-3").children(
				GuideEyebrow(h, {
					game: Option.match(first.game, { onNone: () => "", onSome: ({ title }) => title }),
					map: Option.getOrUndefined(Option.map(first.map, ({ title }) => title)),
					state: zombie.state,
				}),
				h.h1
					.class("text-gradient pb-1 text-4xl font-extrabold md:text-5xl dark:dark-text-gradient")
					.children(zombie.title),
				h.p.class("text-pretty text-muted-foreground").children(zombie.description),
				h.div
					.class(
						"mt-1 flex items-start justify-between gap-4 text-sm text-muted-foreground md:items-center",
					)
					.children(
						LastUpdated(h, { props: { lastModified: guide.lastModified } }),
						ShareButton(h, {
							props: { url: `${SITE_ORIGIN}${pathOf(zombie)}`, class: "-my-1.5 w-fit" },
						}),
					),
				h.dl
					.class(
						"mt-4 divide-y divide-foreground/10 border-y border-foreground/10 text-sm md:border-b-0",
					)
					.children(
						...Arr.map(facts, ([label, value]) =>
							h.div
								.class(
									"grid grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-4 py-3 sm:grid-cols-[9.5rem_minmax(0,1fr)]",
								)
								.children(
									h.dt.class("text-muted-foreground").children(label),
									h.dd.class("min-w-0").children(value),
								),
						),
					),
			),
		)
}

const Details = (h: HtmlTypes.H<Message>, { zombie, guide, Tip }: PartOptions): Drawn<Message> =>
	h.div.class("grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]").children(
		h.div
			.class("flex flex-col gap-10")
			.children(
				h.section
					.class("flex flex-col gap-3")
					.children(
						SectionHeading(h, "Spawn behavior"),
						h.p.class("text-sm text-muted-foreground").children(zombie.spawnBehavior),
					),
				h.section
					.class("flex flex-col gap-3")
					.children(
						SectionHeading(h, "Attacks"),
						Arr.isReadonlyArrayNonEmpty(zombie.attacks)
							? h.ul
									.class("flex flex-col gap-4")
									.children(...Arr.map(zombie.attacks, attack => AttackItem(h, attack)))
							: h.p.class("text-sm text-muted-foreground").children("This enemy has no attacks."),
					),
			),
		h.section.class("flex flex-col gap-3").children(
			SectionHeading(h, "Combat strategy"),
			h.div
				.class(cn("typeset text-sm text-foreground dark:text-foreground/80", richStyles["body"]))
				.children(
					...Markdown.viewBlocks(h, Markdown.decodeDocument(guide.document), {
						views: proseViews(),
						inlineIslands: inlineIslands(h, Tip),
					}),
				),
		),
	)

/** The whole page, as its header and its appearances unfold the same list. */
const ZombieGuide = Html.component({
	name: "ZombieGuide",
	props: Schema.Struct({
		zombie: Schema.declare((value): value is Zombie => Predicate.isTagged(value, "Zombie")),
		guide: guides.schema,
	}),
	model: Schema.Struct({ isUnfolded: Schema.Boolean }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ isUnfolded: false }),
	update: {
		ToggledAppearances: ($, { isUnfolded }) => $.evolve({ isUnfolded }),
	},
	subscriptions: () => [linkedToAppearances],
	view: (h, { isUnfolded }) => {
		const { zombie, guide } = h.props
		const appearances = appearancesOf(zombie)
		const { prev, next } = getAdjacentZombies(zombie.id)

		return WithTips(h, guide.tips, ({ Tip, layers }) =>
			h.article
				.class("relative mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-10 pb-6")
				.children(
					h.div.class("absolute inset-x-0 -top-5 z-30 flex justify-center px-6 xl:px-5").children(
						Breadcrumbs(h, {
							links: [
								{ title: "Bestiary", href: "/bestiary" },
								{ title: zombie.title, href: pathOf(zombie) },
							],
						}),
					),
					Header(h, { zombie, guide, Tip }),
					// Stacked on phones, the facts end the header, so their own bottom rule divides it from the
					// body. A separate rule would leave an empty band that reads like a missing row.
					h.div.class("flex flex-col gap-12 border-foreground/10 md:border-t md:pt-10").children(
						showsAppearances(appearances) &&
							AppearancesSection(h, {
								appearances,
								varies: variesByGame(zombie),
								isUnfolded,
								Tip,
							}),
						Details(h, { zombie, guide, Tip }),
					),
					h.section.class("mt-4 flex w-full flex-row items-center justify-center").children(
						// Stacked, Next comes first, as on the guides.
						h.div
							.class(
								"mx-auto flex w-full flex-col-reverse items-center justify-center gap-4 lg:flex-row lg:items-stretch",
							)
							.children(
								Option.getOrNull(Option.map(prev, zombie => NeighborCard(h, zombie, "previous"))),
								Option.getOrNull(Option.map(next, zombie => NeighborCard(h, zombie, "next"))),
							),
					),
					layers,
				),
		)
	},
})

export const ZombiePage = guidePage({
	name: "ZombiePage",
	params: Schema.Struct({ zombieId: Schema.String }),
	find: findZombie,
	guideOf: ({ combatStrategy }) => combatStrategy,
	head: zombie =>
		pageHead({
			title: zombie.title,
			description: `Learn elemental weaknesses, spawn behavior, attacks, and more about the "${zombie.title}" ${zombie.type} Zombie.`,
			path: pathOf(zombie),
			image: Option.getOrUndefined(opengraphImagePath("zombies", zombie.id)),
		}),
	view: (h, zombie, guide) => ZombieGuide(h, { props: { zombie, guide } }),
	missing: ({ zombieId }) => ({
		resource: "Zombie",
		id: zombieId,
		listings: [{ title: "Bestiary", href: "/bestiary" }],
	}),
})
