import type { Crumb } from "@/components/breadcrumbs"
import type { Drawn, Slot } from "@/types/view"
import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Match, Option, Schema } from "effect"
import { Html } from "effect/ui/html"
import {
	Calendar,
	ChevronLeft,
	ChevronRight,
	ChevronsRight,
	ChevronUp,
	Clock,
	Hourglass,
	Link2,
} from "lucide"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { Dot } from "@/components/guide-eyebrow"
import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { getGameTitle } from "@/data/games"
import { getMapTitle } from "@/data/maps"
import { getZombieByKey } from "@/data/zombies"
import { PrivacyPolicyShell } from "@/pages/privacy-policy-shell"
import {
	appearancesOf,
	foldsAppearances,
	showsAppearances,
	VISIBLE_APPEARANCES,
} from "@/pages/zombie-appearances"
import { AppRoute } from "@/routes"
import { capitalize } from "@/utils/shared-functions"

const ImageSpinner = <M>(h: HtmlTypes.H<M>, className?: string) =>
	h.div
		.class(cn("absolute inset-0 flex items-center justify-center rounded-lg", className))
		.attr("aria-hidden", "true")
		.children(
			h.div.class(
				"size-16 animate-spin rounded-full border-[6px] border-border border-r-transparent",
			),
		)

const Fact = <M>(h: HtmlTypes.H<M>, icon: Parameters<typeof Icon<M>>[1], width: string) =>
	h.span
		.class("flex items-center gap-1")
		.children(Icon(h, icon, "size-4"), Skeleton(h, { class: cn("h-4", width) }))

const CopyUrl = <M>(h: HtmlTypes.H<M>, className?: string) =>
	h.span
		.class(cn("flex h-8 items-center gap-1 text-muted-foreground/60", className))
		.children(Icon(h, Link2, "size-4"), "Copy URL")

const Contents = <M>(h: HtmlTypes.H<M>) =>
	h.div.class("contents").children(
		h.aside
			.class("sticky top-20 z-40 ml-4 hidden h-fit w-85 shrink-0 rounded-lg px-6 xl:block")
			.children(
				h.div.class("flex flex-col").children(
					h.div
						.class("mt-4 flex flex-col gap-2")
						.children(
							h.div
								.class("flex items-center justify-between text-xs")
								.children(
									h.span.class("text-muted-foreground").children("Guide progress"),
									h.span.class("font-medium tabular-nums").children("0%"),
								),
							Progress(h, { value: 0, label: "Guide progress", class: "h-1" }),
						),
					h.div.class("-mx-2.5 mt-4 border-t pt-2").children(
						Button(h, {
							variant: "ghost",
							size: "sm",
							class: "h-auto min-h-8 w-full justify-between py-1.5",
						})
							.disabled(true)
							.children(
								h.span.class("text-sm font-medium").children("On this page"),
								Icon(h, ChevronUp, "size-4"),
							),
					),
					h.ul
						.class("flex max-h-[calc(100svh-17rem)] flex-col gap-3 overflow-hidden py-4 pl-1")
						.children(...Arr.makeBy(15, () => h.li.children(Skeleton(h, { class: "h-6 w-full" })))),
				),
			),
		h.div
			.class(
				"sticky top-16 z-30 w-full border-b bg-background/90 p-3 backdrop-blur-sm supports-backdrop-filter:bg-background/60 xl:hidden",
			)
			.children(
				h.div
					.class("flex items-center gap-2 font-bold text-muted-foreground")
					.children(Icon(h, ChevronsRight, "size-5"), "Introduction"),
			),
	)

/** The quest guides' layout, with skeletons where its text goes. */
const QuestLoading = <M>(
	h: HtmlTypes.H<M>,
	{ trail, isMainQuest }: { readonly trail: ReadonlyArray<Crumb>; readonly isMainQuest: boolean },
) => {
	const dotClass = "hidden md:block"

	return h.div
		.attr("aria-busy", "true")
		.class("-mt-10 flex w-full justify-center xl:mt-0")
		.children(
			h.div.class("mx-auto flex w-svw flex-col items-center justify-start xl:mx-4").children(
				h.div.class("flex w-full flex-col xl:flex-row-reverse").children(
					Contents(h),
					h.div.class("flex w-full min-w-0 flex-col items-center justify-center").children(
						h.div.class("relative mt-16 w-full xl:mt-8").children(
							h.div
								.class("relative z-20 mx-auto aspect-video w-full max-w-7xl")
								.children(
									ImageSpinner(h, "h-full w-full xl:rounded-lg"),
									h.div
										.class("absolute -top-10 left-0 z-30 flex w-full justify-center pl-4 xl:pl-0")
										.children(Breadcrumbs(h, { links: trail })),
								),
							h.div
								.class(
									"relative z-20 mx-auto mt-8 mb-10 flex max-w-7xl flex-col justify-center gap-2 border-b-2 px-4 md:mt-16 md:gap-4 md:px-8 md:pb-6",
								)
								.children(
									h.div
										.class("flex w-full flex-col gap-2 md:gap-3")
										.children(
											h.div
												.class("flex h-4 items-center gap-3")
												.children(
													Skeleton(h, { class: "h-3 w-24" }),
													!isMainQuest && Dot(h),
													!isMainQuest && Skeleton(h, { class: "h-3 w-28" }),
												),
											Skeleton(h, { class: "mb-2 h-9 w-2/3 md:h-10 lg:h-12 lg:w-1/2" }),
										),
									h.div
										.class("-mt-1 flex max-w-2xl flex-col gap-2 md:-mt-2")
										.children(
											Skeleton(h, { class: "h-5 w-full" }),
											Skeleton(h, { class: "h-5 w-2/3" }),
										),
									h.div
										.class(
											"mt-4 flex items-start justify-between gap-4 pb-6 text-sm text-muted-foreground md:mt-0 md:items-center md:pb-0",
										)
										.children(
											h.div
												.class(
													"flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-3",
												)
												.children(
													Fact(h, Calendar, "w-36"),
													Dot(h, { class: dotClass }),
													Fact(h, Clock, "w-20"),
													isMainQuest && Dot(h, { class: dotClass }),
													isMainQuest && Skeleton(h, { class: "h-4 w-20" }),
													isMainQuest && Dot(h, { class: dotClass }),
													isMainQuest && Fact(h, Hourglass, "w-36"),
												),
											CopyUrl(h, "-my-1.5 md:my-0"),
										),
								),
							Skeleton(h, {
								class: "mx-auto h-[150svh] w-full max-w-212 dark:bg-accent/50",
							}),
						),
					),
				),
			),
		)
}

const NeighborLoading = <M>(
	h: HtmlTypes.H<M>,
	{ noun, isNext }: { readonly noun: "Relic" | "Zombie"; readonly isNext: boolean },
) =>
	h.div.class("flex w-full max-w-md flex-col overflow-hidden rounded-xl border bg-card").children(
		h.div
			.class(cn("flex", noun === "Relic" && "items-center gap-4 p-4", isNext && "flex-row-reverse"))
			.children(
				Skeleton(h, {
					class:
						noun === "Relic" ? "size-20 shrink-0 rounded-lg" : "w-28 shrink-0 rounded-none sm:w-32",
				}),
				h.div
					.class(cn("flex min-w-0 flex-1 flex-col", noun === "Relic" ? "gap-1.5" : "gap-2 p-4"))
					.children(
						Skeleton(h, { class: "h-5 w-32" }),
						Skeleton(h, { class: "h-6 w-1/2" }),
						Skeleton(h, { class: "h-4 w-full" }),
						noun === "Zombie" && Skeleton(h, { class: "h-4 w-full" }),
						Skeleton(h, { class: "h-4 w-2/3" }),
					),
			),
		h.div
			.class(
				cn(
					"flex min-h-11 items-center justify-between gap-3 border-t border-foreground/10 px-4 py-3 text-sm font-medium text-muted-foreground",
					isNext && "flex-row-reverse",
				),
			)
			.children(
				h.span
					.class("inline-flex items-center gap-0.5")
					.children(
						!isNext && Icon(h, ChevronLeft, "size-4"),
						`${isNext ? "Next" : "Previous"} ${noun}`,
						isNext && Icon(h, ChevronRight, "size-4"),
					),
				Skeleton(h, { class: "h-4 w-20" }),
			),
	)

const RelicLoading = <M>(h: HtmlTypes.H<M>, trail: ReadonlyArray<Crumb>) => {
	const dotClass = "hidden sm:block"

	return h.section
		.attr("aria-busy", "true")
		.class("mx-auto -mt-10 md:py-12 xl:mt-0")
		.children(
			h.div
				.class("flex w-full flex-col xl:flex-row-reverse")
				.children(
					Contents(h),
					h.article
						.class("mx-auto w-full max-w-6xl min-w-0 space-y-8")
						.children(
							h.header
								.class(
									"relative mx-4 mt-16 max-w-4xl space-y-6 border-b pb-8 text-center lg:mx-auto xl:mt-0",
								)
								.children(
									h.div
										.class(
											"relative mx-auto size-64 overflow-hidden rounded-lg bg-muted dark:bg-accent/30",
										)
										.children(ImageSpinner(h)),
									h.div
										.class("absolute -top-10 left-0 flex w-full justify-center pl-4 xl:pl-0")
										.children(Breadcrumbs(h, { links: trail })),
									h.div
										.class("space-y-4")
										.children(
											h.div
												.class("flex h-4 items-center justify-center gap-3")
												.children(
													Skeleton(h, { class: "h-3 w-24" }),
													Dot(h),
													Skeleton(h, { class: "h-3 w-28" }),
												),
											Skeleton(h, { class: "mx-auto h-10 w-3/4 md:h-12 md:w-1/2" }),
											h.div
												.class(
													"flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-sm text-muted-foreground sm:gap-x-3",
												)
												.children(
													Skeleton(h, { class: "h-4 w-20" }),
													Dot(h, { class: dotClass }),
													Fact(h, Hourglass, "w-36"),
													Dot(h, { class: dotClass }),
													Fact(h, Calendar, "w-36"),
													Dot(h, { class: dotClass }),
													Fact(h, Clock, "w-20"),
													Dot(h, { class: dotClass }),
													CopyUrl(h),
												),
										),
								),
							h.div
								.class("relative w-full px-4")
								.children(Skeleton(h, { class: "h-[50svh] w-full" })),
							h.div
								.class(
									"mx-auto mt-8 flex w-full max-w-4xl flex-col-reverse items-center justify-center gap-4 px-4 sm:flex-row sm:items-stretch",
								)
								.children(
									NeighborLoading(h, { noun: "Relic", isNext: false }),
									NeighborLoading(h, { noun: "Relic", isNext: true }),
								),
						),
				),
		)
}

const Lines = <M>(h: HtmlTypes.H<M>, count: number) =>
	h.div
		.class("flex flex-col gap-2")
		.children(
			...Arr.makeBy(count, index =>
				Skeleton(h, { class: cn("h-4", index === count - 1 ? "w-1/2" : "w-full") }),
			),
		)

const ZombieLoading = <M>(h: HtmlTypes.H<M>, zombieId: string, trail: ReadonlyArray<Crumb>) => {
	const section = (title: string, ...content: ReadonlyArray<Slot<M>>) =>
		h.section
			.class("flex flex-col gap-3")
			.children(h.h2.class("text-xl font-bold tracking-tight").children(title), ...content)

	// As many rows as the page will show, and no section at all where it has none.
	const appearances = getZombieByKey(zombieId).pipe(
		Option.map(appearancesOf),
		Option.filter(showsAppearances),
		Option.getOrElse(Arr.empty),
	)

	const folds = foldsAppearances(appearances.length)

	return h.article
		.attr("aria-busy", "true")
		.class("relative mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-10 pb-6")
		.children(
			h.div
				.class("absolute inset-x-0 -top-5 z-30 flex justify-center px-6 xl:px-5")
				.children(Breadcrumbs(h, { links: trail })),
			h.header
				.class("grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start")
				.children(
					ImageSpinner(h, "static aspect-square h-auto w-full rounded-lg border"),
					h.div
						.class("flex flex-col gap-3")
						.children(
							Skeleton(h, { class: "h-4 w-48" }),
							Skeleton(h, { class: "h-10 w-2/3 md:h-12" }),
							h.div
								.class("flex flex-col gap-2")
								.children(
									Skeleton(h, { class: "h-5 w-full" }),
									Skeleton(h, { class: "h-5 w-1/2" }),
								),
							Skeleton(h, { class: "mt-1 h-5 w-56" }),
							h.div
								.class(
									"mt-4 divide-y divide-foreground/10 border-y border-foreground/10 md:border-b-0",
								)
								.children(
									...Arr.map(["Type", "Speed", "Weak points", "Weaknesses"], label =>
										h.div
											.class(
												"grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 py-3 text-sm sm:grid-cols-[9.5rem_minmax(0,1fr)]",
											)
											.children(
												h.span.class("text-muted-foreground").children(label),
												Skeleton(h, { class: "h-4 w-24" }),
											),
									),
								),
						),
				),
			h.div
				.class("flex flex-col gap-12 border-foreground/10 md:border-t md:pt-10")
				.children(
					Arr.isReadonlyArrayNonEmpty(appearances) &&
						section(
							"Appearances",
							h.div
								.class("flex flex-col pt-1")
								.children(
									...Arr.map(
										Arr.take(appearances, folds ? VISIBLE_APPEARANCES : appearances.length),
										() =>
											h.div
												.class("grid grid-cols-[2.75rem_0.75rem_minmax(0,1fr)] gap-x-3 pb-4")
												.children(
													Skeleton(h, { class: "mt-0.5 h-3 w-8" }),
													Skeleton(h, { class: "mt-1 size-3 rounded-full" }),
													h.div
														.class("flex flex-col gap-2 md:flex-row md:gap-6")
														.children(
															Skeleton(h, { class: "h-4 w-32 md:w-44" }),
															Skeleton(h, { class: "h-4 w-56" }),
														),
												),
									),
									folds &&
										h.div
											.class("flex justify-center border-t border-foreground/10 pt-3")
											.children(Skeleton(h, { class: "h-4 w-36" })),
								),
						),
					h.div
						.class("grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")
						.children(
							h.div
								.class("flex flex-col gap-10")
								.children(
									section("Spawn behavior", Lines(h, 3)),
									section(
										"Attacks",
										h.div
											.class("flex flex-col gap-4")
											.children(
												...Arr.makeBy(3, () =>
													h.div
														.class("flex flex-col gap-2 border-l-2 pl-4")
														.children(
															Skeleton(h, { class: "h-5 w-36" }),
															Skeleton(h, { class: "h-4 w-full" }),
														),
												),
											),
									),
								),
							section("Combat strategy", Lines(h, 4)),
						),
				),
			h.section
				.class(
					"mx-auto mt-4 flex w-full flex-col-reverse items-center justify-center gap-4 lg:flex-row lg:items-stretch",
				)
				.children(
					NeighborLoading(h, { noun: "Zombie", isNext: false }),
					NeighborLoading(h, { noun: "Zombie", isNext: true }),
				),
		)
}

/** What stands in for a page that takes long to load, in the shape of the page to come. */
export const LoadingPage = Html.component({
	name: "LoadingPage",
	props: Schema.Struct({ route: AppRoute }),
	model: Schema.Null,
	message: Schema.Never,
}).make({
	init: () => null,
	update: $ => $.model,
	view: h => {
		const { route } = h.props
		const path = AppRoute.printPath(route)

		return Match.value(route).pipe(
			Match.withReturnType<Drawn<never>>(),
			Match.tags({
				MainQuest: ({ params: { gameId, mapId } }) =>
					QuestLoading(h, {
						isMainQuest: true,
						trail: [
							{ title: "Main Quests", href: "/main-quests" },
							{
								title: getGameTitle(gameId),
								href: AppRoute.MainQuests.href({ search: { game: [gameId] } }),
							},
							{ title: getMapTitle(mapId), href: path },
						],
					}),
				SideQuest: ({ params: { gameId, mapId, questId } }) =>
					QuestLoading(h, {
						isMainQuest: false,
						trail: [
							{ title: "Side Quests", href: "/side-quests" },
							{
								title: getGameTitle(gameId),
								href: AppRoute.SideQuests.href({ search: { game: [gameId] } }),
							},
							{
								title: getMapTitle(mapId),
								href: AppRoute.SideQuests.href({ search: { map: [mapId] } }),
							},
							{ title: capitalize(questId), href: path },
						],
					}),
				Relic: ({ params: { relicId } }) =>
					RelicLoading(h, [
						{ title: "Relics", href: "/relics" },
						{ title: capitalize(relicId), href: path },
					]),
				Zombie: ({ params: { zombieId } }) =>
					ZombieLoading(h, zombieId, [
						{ title: "Bestiary", href: "/bestiary" },
						{ title: capitalize(zombieId), href: path },
					]),
				PrivacyPolicy: () =>
					PrivacyPolicyShell(h, {
						updated: h.span
							.class("text-sm text-muted-foreground")
							.children("Last Updated: ", Skeleton(h, { class: "inline-block h-2.5 w-20" })),
						body: Skeleton(h, { class: "h-[150dvh] w-full max-w-176 dark:bg-accent/50" }),
					}).attr("aria-busy", "true"),
			}),
			Match.orElse(() => h.div()),
		)
	},
})
