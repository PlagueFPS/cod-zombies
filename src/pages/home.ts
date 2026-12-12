import type { Drawn } from "@/types/view"
import { Array as Arr, Record as Rec, Schema } from "effect"
import { Html } from "effect/ui/html"
import { BestiaryCard } from "@/components/bestiary-card"
import { GridSection, GridSectionHeader } from "@/components/grid-section"
import { HeroSection } from "@/components/hero-section"
import { MapPreviewCard } from "@/components/map-preview-card"
import { MainQuestCard, SideQuestCard } from "@/components/quest-card"
import { RelicCard } from "@/components/relic-card"
import { getInteractiveMaps } from "@/data/interactive-map"
import mapSummaries from "@/data/map-summaries.build"
import { getMapsWithMainQuest } from "@/data/maps"
import { getRelics } from "@/data/relics"
import { getSideQuests } from "@/data/side-quests"
import { getZombies } from "@/data/zombies"
import { homeHead } from "@/page-head"
import { AppRoute } from "@/routes"
import { HOME_PREVIEW_LIMIT } from "@/utils/constants"

interface PreviewSectionOptions<M> {
	readonly title: string
	readonly intro: string
	readonly href: string
	readonly mobileTitleSize?: "md"
	readonly cards: ReadonlyArray<Drawn<M>>
}

const PreviewSection = <M>(
	h: Html.H<M>,
	{ title, intro, href, mobileTitleSize, cards }: PreviewSectionOptions<M>,
) =>
	GridSection(h, { class: "gap-6" }).children(
		GridSectionHeader(h, { title, viewAllHref: href, mobileTitleSize }),
		h.div
			.class("flex flex-col gap-6")
			.children(
				h.p.class("-mt-4 text-muted-foreground sm:text-lg").children(intro),
				h.div
					.class("grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3")
					.children(...cards),
			),
	)

const preview = <T>(entries: ReadonlyArray<T>) => Arr.take(entries, HOME_PREVIEW_LIMIT)

export const HomePage = Html.component({
	name: "HomePage",
	model: Schema.Null,
	message: Schema.Never,
}).make({
	init: () => null,
	update: $ => $.model,
	head: homeHead,
	view: h =>
		h.div.class("container flex flex-col items-center justify-center gap-12").children(
			HeroSection(h),
			h.section.class("my-8 flex w-full max-w-6xl flex-col gap-12").children(
				PreviewSection(h, {
					title: "Main Quests",
					intro: "Discover the main story told within the mode.",
					href: AppRoute.MainQuests.href(),
					// Only the first card is on the first screen, so only it may compete with the CSS.
					cards: Arr.map(preview(getMapsWithMainQuest()), (quest, index) =>
						MainQuestCard(h, {
							quest,
							loading: index === 0 ? "eager" : "lazy",
							fetchPriority: index === 0 ? "high" : undefined,
						}),
					),
				}),
				PreviewSection(h, {
					title: "Side Quests",
					intro: "Discover the hidden secrets and rewards beyond the main story.",
					href: AppRoute.SideQuests.href(),
					cards: Arr.map(preview(getSideQuests()), quest => SideQuestCard(h, { quest })),
				}),
				PreviewSection(h, {
					title: "Cursed Relics",
					intro: "Learn how to unlock all discovered relics hidden within the Cursed mode.",
					href: AppRoute.Relics.href(),
					cards: Arr.map(preview(getRelics()), relic => RelicCard(h, { relic })),
				}),
				PreviewSection(h, {
					title: "Bestiary",
					intro:
						"Discover the weaknesses, behavior, and strategies for defeating all enemy types within the mode.",
					href: AppRoute.Bestiary.href(),
					cards: Arr.map(preview(getZombies()), zombie => BestiaryCard(h, { zombie })),
				}),
				PreviewSection(h, {
					title: "Interactive Maps",
					intro:
						"Browse our collection of interactive maps showcasing key spawn points, locations, and more.",
					href: AppRoute.Maps.href(),
					mobileTitleSize: "md",
					cards: Arr.map(preview(getInteractiveMaps()), map =>
						MapPreviewCard(h, { map, level: 3, summary: Rec.get(mapSummaries, map.id) }),
					),
				}),
			),
		),
})
