import { cn } from "cn"
import { Schema } from "effect"
import { Calendar, Clock, Hourglass } from "lucide"
import { Dot } from "@/components/guide-eyebrow"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { Skeleton } from "@/components/ui/skeleton"
import {
	Contents,
	CopyUrl,
	Fact,
	ImageSpinner,
	loadingPage,
	NeighborLoading,
} from "@/pages/loading/loading-parts"
import { AppRoute } from "@/routes"
import { capitalize } from "@/utils/format"

export const RelicLoading = loadingPage({
	name: "RelicLoading",
	params: Schema.Struct({ gameId: Schema.String, relicId: Schema.String }),
	view: (h, { gameId, relicId }) => {
		const dotClass = cn("hidden sm:block")

		return h.section
			.attr("aria-busy", "true")
			.class("mx-auto -mt-10 md:py-12 xl:mt-0")
			.children(
				h.div.class("flex w-full flex-col xl:flex-row-reverse").children(
					Contents(h),
					h.article.class("mx-auto w-full max-w-6xl min-w-0 space-y-8").children(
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
									.children(
										Breadcrumbs(h, {
											links: [
												{ title: "Relics", href: "/relics" },
												{
													title: capitalize(relicId),
													href: AppRoute.Relic.href({ params: { gameId, relicId } }),
												},
											],
										}),
									),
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
	},
})
