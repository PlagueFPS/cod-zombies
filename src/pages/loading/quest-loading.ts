import type { Crumb } from "@/components/layout/breadcrumbs"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Schema } from "effect"
import { Calendar, Clock, Hourglass } from "lucide"
import { Dot } from "@/components/guide-eyebrow"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { Skeleton } from "@/components/ui/skeleton"
import { getGameTitle } from "@/data/games"
import { getMapTitle } from "@/data/maps"
import { Contents, CopyUrl, Fact, ImageSpinner, loadingPage } from "@/pages/loading/loading-parts"
import { AppRoute } from "@/routes"
import { capitalize } from "@/utils/format"

/** The quest guides' layout, with skeletons where its text goes. */
const QuestLoading = <M>(
	h: Html.H<M>,
	{ trail, isMainQuest }: { readonly trail: ReadonlyArray<Crumb>; readonly isMainQuest: boolean },
) => {
	const dotClass = cn("hidden md:block")

	return h.div
		.attr("aria-busy", "true")
		.class(cn("-mt-10 flex w-full justify-center xl:mt-0"))
		.children(
			h.div.class(cn("mx-auto flex w-svw flex-col items-center justify-start xl:mx-4")).children(
				h.div.class(cn("flex w-full flex-col xl:flex-row-reverse")).children(
					Contents(h),
					h.div.class(cn("flex w-full min-w-0 flex-col items-center justify-center")).children(
						h.div.class(cn("relative mt-16 w-full xl:mt-8")).children(
							h.div
								.class(cn("relative z-20 mx-auto aspect-video w-full max-w-7xl"))
								.children(
									ImageSpinner(h, "h-full w-full xl:rounded-lg"),
									h.div
										.class(
											cn("absolute -top-10 left-0 z-30 flex w-full justify-center pl-4 xl:pl-0"),
										)
										.children(Breadcrumbs(h, { links: trail })),
								),
							h.div
								.class(
									cn(
										"relative z-20 mx-auto mt-8 mb-10 flex max-w-7xl flex-col justify-center gap-2 border-b-2 px-4 md:mt-16 md:gap-4 md:px-8 md:pb-6",
									),
								)
								.children(
									h.div
										.class(cn("flex w-full flex-col gap-2 md:gap-3"))
										.children(
											h.div
												.class(cn("flex h-4 items-center gap-3"))
												.children(
													Skeleton(h, { class: cn("h-3 w-24") }),
													!isMainQuest && Dot(h),
													!isMainQuest && Skeleton(h, { class: cn("h-3 w-28") }),
												),
											Skeleton(h, { class: cn("mb-2 h-9 w-2/3 md:h-10 lg:h-12 lg:w-1/2") }),
										),
									h.div
										.class(cn("-mt-1 flex max-w-2xl flex-col gap-2 md:-mt-2"))
										.children(
											Skeleton(h, { class: cn("h-5 w-full") }),
											Skeleton(h, { class: cn("h-5 w-2/3") }),
										),
									h.div
										.class(
											cn(
												"mt-4 flex items-start justify-between gap-4 pb-6 text-sm text-muted-foreground md:mt-0 md:items-center md:pb-0",
											),
										)
										.children(
											h.div
												.class(
													cn(
														"flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-3",
													),
												)
												.children(
													Fact(h, Calendar, "w-36"),
													Dot(h, { class: dotClass }),
													Fact(h, Clock, "w-20"),
													isMainQuest && Dot(h, { class: dotClass }),
													isMainQuest && Skeleton(h, { class: cn("h-4 w-20") }),
													isMainQuest && Dot(h, { class: dotClass }),
													isMainQuest && Fact(h, Hourglass, "w-36"),
												),
											CopyUrl(h, "-my-1.5 md:my-0"),
										),
								),
							Skeleton(h, {
								class: cn("mx-auto h-[150svh] w-full max-w-212 dark:bg-accent/50"),
							}),
						),
					),
				),
			),
		)
}

export const MainQuestLoading = loadingPage({
	name: "MainQuestLoading",
	params: Schema.Struct({ gameId: Schema.String, mapId: Schema.String }),
	view: (h, { gameId, mapId }) =>
		QuestLoading(h, {
			isMainQuest: true,
			trail: [
				{ title: "Main Quests", href: "/main-quests" },
				{
					title: getGameTitle(gameId),
					href: AppRoute.MainQuests.href({ search: { game: [gameId] } }),
				},
				{
					title: getMapTitle(mapId),
					href: AppRoute.MainQuest.href({ params: { gameId, mapId } }),
				},
			],
		}),
})

export const SideQuestLoading = loadingPage({
	name: "SideQuestLoading",
	params: Schema.Struct({
		gameId: Schema.String,
		mapId: Schema.String,
		questId: Schema.String,
	}),
	view: (h, { gameId, mapId, questId }) =>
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
				{
					title: capitalize(questId),
					href: AppRoute.SideQuest.href({ params: { gameId, mapId, questId } }),
				},
			],
		}),
})
