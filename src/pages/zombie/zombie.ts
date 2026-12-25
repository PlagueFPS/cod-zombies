import { cn } from "cn"
import { Effect, Option, Predicate, Queue, Schema, Stream } from "effect"
import { Subscription, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { findZombie, getAdjacentZombies, type Zombie } from "@/data/zombies"
import { guides } from "@/guides/guide-query"
import { WithTips } from "@/guides/tips"
import { guidePage } from "@/pages/guide-page"
import { appearancesOf, showsAppearances } from "@/pages/zombie/appearances"
import {
	APPEARANCES,
	AppearancesSection,
	variesByGame,
	ZombieDetails,
	ZombieHeader,
	ZombieNeighborCard,
	zombiePath,
} from "@/pages/zombie/sections"
import { pageHead } from "@/seo"
import { opengraphImagePath } from "@/utils/opengraph-image-url"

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
				.class(cn("relative mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-10 pb-6"))
				.children(
					h.div
						.class(cn("absolute inset-x-0 -top-5 z-30 flex justify-center px-6 xl:px-5"))
						.children(
							Breadcrumbs(h, {
								links: [
									{ title: "Bestiary", href: "/bestiary" },
									{ title: zombie.title, href: zombiePath(zombie) },
								],
							}),
						),
					ZombieHeader(h, {
						zombie,
						guide,
						Tip,
						onOpenAppearances: Message.ToggledAppearances({ isUnfolded: true }),
					}),
					// Stacked on phones, the facts end the header, so their own bottom rule divides it from the
					// body. A separate rule would leave an empty band that reads like a missing row.
					h.div
						.class(cn("flex flex-col gap-12 border-foreground/10 md:border-t md:pt-10"))
						.children(
							showsAppearances(appearances) &&
								AppearancesSection(h, {
									appearances,
									varies: variesByGame(zombie),
									isUnfolded,
									onToggle: open => Message.ToggledAppearances({ isUnfolded: open }),
									Tip,
								}),
							ZombieDetails(h, { zombie, guide, Tip }),
						),
					h.section.class(cn("mt-4 flex w-full flex-row items-center justify-center")).children(
						// Stacked, Next comes first, as on the guides.
						h.div
							.class(
								cn(
									"mx-auto flex w-full flex-col-reverse items-center justify-center gap-4 lg:flex-row lg:items-stretch",
								),
							)
							.children(
								prev.pipe(
									Option.map(entry => ZombieNeighborCard(h, entry, "previous")),
									Option.getOrNull,
								),
								next.pipe(
									Option.map(entry => ZombieNeighborCard(h, entry, "next")),
									Option.getOrNull,
								),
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
			path: zombiePath(zombie),
			image: Option.getOrUndefined(opengraphImagePath("zombies", zombie.id)),
		}),
	view: (h, zombie, guide) => ZombieGuide(h, { props: { zombie, guide } }),
	missing: ({ zombieId }) => ({
		resource: "Zombie",
		id: zombieId,
		listings: [{ title: "Bestiary", href: "/bestiary" }],
	}),
})
