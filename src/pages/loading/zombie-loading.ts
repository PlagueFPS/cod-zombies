import type { Slot } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Option, Schema } from "effect"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { Skeleton } from "@/components/ui/skeleton"
import { getZombieByKey } from "@/data/zombies"
import { ImageSpinner, loadingPage, NeighborLoading } from "@/pages/loading/loading-parts"
import {
	appearancesOf,
	foldsAppearances,
	showsAppearances,
	VISIBLE_APPEARANCES,
} from "@/pages/zombie/appearances"
import { AppRoute } from "@/routes"
import { capitalize } from "@/utils/format"

const Lines = <M>(h: Html.H<M>, count: number) =>
	h.div
		.class(cn("flex flex-col gap-2"))
		.children(
			...Arr.makeBy(count, index =>
				Skeleton(h, { class: cn("h-4", index === count - 1 ? "w-1/2" : "w-full") }),
			),
		)

const Section = <M>(h: Html.H<M>, title: string, ...content: ReadonlyArray<Slot<M>>) =>
	h.section
		.class(cn("flex flex-col gap-3"))
		.children(h.h2.class(cn("text-xl font-bold tracking-tight")).children(title), ...content)

export const ZombieLoading = loadingPage({
	name: "ZombieLoading",
	params: Schema.Struct({ zombieId: Schema.String }),
	view: (h, { zombieId }) => {
		// As many rows as the page will show, and no section at all where it has none.
		const appearances = getZombieByKey(zombieId).pipe(
			Option.map(appearancesOf),
			Option.filter(showsAppearances),
			Option.getOrElse(Arr.empty),
		)

		const folds = foldsAppearances(appearances.length)

		return h.article
			.attr("aria-busy", "true")
			.class(cn("relative mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-10 pb-6"))
			.children(
				h.div.class(cn("absolute inset-x-0 -top-5 z-30 flex justify-center px-6 xl:px-5")).children(
					Breadcrumbs(h, {
						links: [
							{ title: "Bestiary", href: "/bestiary" },
							{ title: capitalize(zombieId), href: AppRoute.Zombie.href({ params: { zombieId } }) },
						],
					}),
				),
				h.header
					.class(cn("grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start"))
					.children(
						ImageSpinner(h, "static aspect-square h-auto w-full rounded-lg border"),
						h.div
							.class(cn("flex flex-col gap-3"))
							.children(
								Skeleton(h, { class: cn("h-4 w-48") }),
								Skeleton(h, { class: cn("h-10 w-2/3 md:h-12") }),
								h.div
									.class(cn("flex flex-col gap-2"))
									.children(
										Skeleton(h, { class: cn("h-5 w-full") }),
										Skeleton(h, { class: cn("h-5 w-1/2") }),
									),
								Skeleton(h, { class: cn("mt-1 h-5 w-56") }),
								h.div
									.class(
										cn(
											"mt-4 divide-y divide-foreground/10 border-y border-foreground/10 md:border-b-0",
										),
									)
									.children(
										...Arr.map(["Type", "Speed", "Weak points", "Weaknesses"], label =>
											h.div
												.class(
													cn(
														"grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 py-3 text-sm sm:grid-cols-[9.5rem_minmax(0,1fr)]",
													),
												)
												.children(
													h.span.class(cn("text-muted-foreground")).children(label),
													Skeleton(h, { class: cn("h-4 w-24") }),
												),
										),
									),
							),
					),
				h.div
					.class(cn("flex flex-col gap-12 border-foreground/10 md:border-t md:pt-10"))
					.children(
						Arr.isReadonlyArrayNonEmpty(appearances) &&
							Section(
								h,
								"Appearances",
								h.div
									.class(cn("flex flex-col pt-1"))
									.children(
										...Arr.map(
											Arr.take(appearances, folds ? VISIBLE_APPEARANCES : appearances.length),
											() =>
												h.div
													.class(cn("grid grid-cols-[2.75rem_0.75rem_minmax(0,1fr)] gap-x-3 pb-4"))
													.children(
														Skeleton(h, { class: cn("mt-0.5 h-3 w-8") }),
														Skeleton(h, { class: cn("mt-1 size-3 rounded-full") }),
														h.div
															.class(cn("flex flex-col gap-2 md:flex-row md:gap-6"))
															.children(
																Skeleton(h, { class: cn("h-4 w-32 md:w-44") }),
																Skeleton(h, { class: cn("h-4 w-56") }),
															),
													),
										),
										folds &&
											h.div
												.class(cn("flex justify-center border-t border-foreground/10 pt-3"))
												.children(Skeleton(h, { class: cn("h-4 w-36") })),
									),
							),
						h.div
							.class(cn("grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"))
							.children(
								h.div
									.class(cn("flex flex-col gap-10"))
									.children(
										Section(h, "Spawn behavior", Lines(h, 3)),
										Section(
											h,
											"Attacks",
											h.div
												.class(cn("flex flex-col gap-4"))
												.children(
													...Arr.makeBy(3, () =>
														h.div
															.class(cn("flex flex-col gap-2 border-l-2 pl-4"))
															.children(
																Skeleton(h, { class: cn("h-5 w-36") }),
																Skeleton(h, { class: cn("h-4 w-full") }),
															),
													),
												),
										),
									),
								Section(h, "Combat strategy", Lines(h, 4)),
							),
					),
				h.section
					.class(
						cn(
							"mx-auto mt-4 flex w-full flex-col-reverse items-center justify-center gap-4 lg:flex-row lg:items-stretch",
						),
					)
					.children(
						NeighborLoading(h, { noun: "Zombie", isNext: false }),
						NeighborLoading(h, { noun: "Zombie", isNext: true }),
					),
			)
	},
})
