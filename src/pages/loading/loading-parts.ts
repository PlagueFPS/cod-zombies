import type { Drawn } from "@/types/ui"
import { cn } from "cn"
import { Array as Arr, Schema } from "effect"
import { Html } from "effect/ui/html"
import { ChevronLeft, ChevronRight, ChevronsRight, ChevronUp, Link2 } from "lucide"
import { Icon } from "@/components/icons/icon"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"

interface LoadingPage<Params> {
	readonly name: string
	/** The params of the page's route. */
	readonly params: Schema.Codec<Params, unknown>
	readonly view: <M>(h: Html.H<M>, params: Params) => Drawn<M>
}

/** What stands in for a page while it loads, in the shape of the page to come. */
export const loadingPage = <Params>({ name, params, view }: LoadingPage<Params>) =>
	Html.component({
		name,
		props: Schema.Struct({ params }),
		model: Schema.Null,
		message: Schema.Never,
	}).make({
		init: () => null,
		update: $ => $.model,
		view: h => view(h, h.props.params),
	})

export const ImageSpinner = <M>(h: Html.H<M>, className?: string) =>
	h.div
		.class(cn("absolute inset-0 flex items-center justify-center rounded-lg", className))
		.attr("aria-hidden", "true")
		.children(
			h.div.class(
				cn("size-16 animate-spin rounded-full border-[6px] border-border border-r-transparent"),
			),
		)

export const Fact = <M>(h: Html.H<M>, icon: Parameters<typeof Icon<M>>[1], width: string) =>
	h.span
		.class(cn("flex items-center gap-1"))
		.children(Icon(h, icon, cn("size-4")), Skeleton(h, { class: cn("h-4", width) }))

export const CopyUrl = <M>(h: Html.H<M>, className?: string) =>
	h.span
		.class(cn("flex h-8 items-center gap-1 text-muted-foreground/60", className))
		.children(Icon(h, Link2, cn("size-4")), "Copy URL")

/** The table of contents beside a guide, and the bar it becomes on a narrow screen. */
export const Contents = <M>(h: Html.H<M>) =>
	h.div.class(cn("contents")).children(
		h.aside
			.class(cn("sticky top-20 z-40 ml-4 hidden h-fit w-85 shrink-0 rounded-lg px-6 xl:block"))
			.children(
				h.div.class(cn("flex flex-col")).children(
					h.div
						.class(cn("mt-4 flex flex-col gap-2"))
						.children(
							h.div
								.class(cn("flex items-center justify-between text-xs"))
								.children(
									h.span.class(cn("text-muted-foreground")).children("Guide progress"),
									h.span.class(cn("font-medium tabular-nums")).children("0%"),
								),
							Progress(h, { value: 0, label: "Guide progress", class: cn("h-1") }),
						),
					h.div.class(cn("-mx-2.5 mt-4 border-t pt-2")).children(
						Button(h, {
							variant: "ghost",
							size: "sm",
							class: cn("h-auto min-h-8 w-full justify-between py-1.5"),
						})
							.disabled(true)
							.children(
								h.span.class(cn("text-sm font-medium")).children("On this page"),
								Icon(h, ChevronUp, cn("size-4")),
							),
					),
					h.ul
						.class(cn("flex max-h-[calc(100svh-17rem)] flex-col gap-3 overflow-hidden py-4 pl-1"))
						.children(
							...Arr.makeBy(15, () => h.li.children(Skeleton(h, { class: cn("h-6 w-full") }))),
						),
				),
			),
		h.div
			.class(
				cn(
					"sticky top-16 z-30 w-full border-b bg-background/90 p-3 backdrop-blur-sm supports-backdrop-filter:bg-background/60 xl:hidden",
				),
			)
			.children(
				h.div
					.class(cn("flex items-center gap-2 font-bold text-muted-foreground"))
					.children(Icon(h, ChevronsRight, cn("size-5")), "Introduction"),
			),
	)

export const NeighborLoading = <M>(
	h: Html.H<M>,
	{ noun, isNext }: { readonly noun: "Relic" | "Zombie"; readonly isNext: boolean },
) =>
	h.div
		.class(cn("flex w-full max-w-md flex-col overflow-hidden rounded-xl border bg-card"))
		.children(
			h.div
				.class(
					cn("flex", noun === "Relic" && "items-center gap-4 p-4", isNext && "flex-row-reverse"),
				)
				.children(
					Skeleton(h, {
						class: cn(
							noun === "Relic"
								? "size-20 shrink-0 rounded-lg"
								: "w-28 shrink-0 rounded-none sm:w-32",
						),
					}),
					h.div
						.class(cn("flex min-w-0 flex-1 flex-col", noun === "Relic" ? "gap-1.5" : "gap-2 p-4"))
						.children(
							Skeleton(h, { class: cn("h-5 w-32") }),
							Skeleton(h, { class: cn("h-6 w-1/2") }),
							Skeleton(h, { class: cn("h-4 w-full") }),
							noun === "Zombie" && Skeleton(h, { class: cn("h-4 w-full") }),
							Skeleton(h, { class: cn("h-4 w-2/3") }),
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
						.class(cn("inline-flex items-center gap-0.5"))
						.children(
							!isNext && Icon(h, ChevronLeft, cn("size-4")),
							`${isNext ? "Next" : "Previous"} ${noun}`,
							isNext && Icon(h, ChevronRight, cn("size-4")),
						),
					Skeleton(h, { class: cn("h-4 w-20") }),
				),
		)
