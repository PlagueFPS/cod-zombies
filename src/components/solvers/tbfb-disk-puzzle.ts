import type { Styled } from "@/types/ui"
import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Check, ChevronRight } from "lucide"
import { Icon } from "@/components/icons/icon"
import {
	SolverCard,
	SolverHeader,
	SolverPrompt,
	SolverResetButton,
	SolverResult,
} from "@/components/solvers/solver-primitives"
import { CardContent } from "@/components/ui/card"
import {
	DISK_SELECTION_SIZE,
	diskInsertionOrders,
	TbfbDiskSymbolId,
} from "@/data/solvers/tbfb-disk-paths"
import {
	getTbfbDiskSymbol,
	TBFB_DISK_SYMBOLS,
	type TbfbDiskSymbol,
} from "@/data/solvers/tbfb-disk-puzzle"

const DiskMessage = UiSchema.TaggedEnum({
	ToggledSymbol: { symbolId: TbfbDiskSymbolId },
	PressedReset: {},
})

const isFull = (selected: ReadonlyArray<TbfbDiskSymbolId>) =>
	selected.length === DISK_SELECTION_SIZE

/** Whether a symbol has to wait for another to be unpicked. */
const isLocked = (selected: ReadonlyArray<TbfbDiskSymbolId>, symbolId: TbfbDiskSymbolId) =>
	isFull(selected) && !selected.includes(symbolId)

/** Finds the order to insert four floppy disks in The Beast from Beyond. */
export const TbfbDiskPuzzle = Html.component({
	name: "TbfbDiskPuzzle",
	/** The picked symbols, in the order they were picked. */
	model: Schema.Array(TbfbDiskSymbolId),
	message: DiskMessage,
	restore: false,
}).make({
	init: () => [],
	update: {
		ToggledSymbol: ({ model: selected }, { symbolId }) => {
			if (selected.includes(symbolId)) return Arr.filter(selected, id => id !== symbolId)

			return isLocked(selected, symbolId) ? selected : [...selected, symbolId]
		},
		PressedReset: () => [],
	},
	view: (h, selected) =>
		SolverCard(h, { class: cn("max-w-xl") }).children(
			SolverHeader(h, {
				title: "Floppy Disk Order",
				description:
					"Select the four symbols on your disks. Matching paths are listed in left-to-right insertion order.",
				badge: h.span
					.class(cn("tabular-nums"))
					.children(`${selected.length} / ${DISK_SELECTION_SIZE} selected`),
			}),
			CardContent(h, { class: cn("space-y-4 px-5") }).children(
				h.div
					.class(
						cn("mx-auto w-fit rounded-2xl border border-border/80 bg-disk/90 p-3 shadow-inner"),
					)
					.children(
						h.div
							.class(cn("grid grid-cols-4 gap-2"))
							.attrs({ role: "group", "aria-label": "Disk symbols" })
							.children(
								...Arr.map(TBFB_DISK_SYMBOLS, symbol => {
									const picked = selected.includes(symbol.id)
									const locked = isLocked(selected, symbol.id)

									return h.button
										.class(
											cn(
												"relative flex size-16 items-center justify-center rounded-xl bg-disk-face text-disk ring-2 ring-transparent transition-[transform,opacity,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:ring-ring sm:size-20",
												!locked && "hover:shadow-md active:scale-[0.96]",
												picked && "shadow-sm ring-primary",
												locked && "opacity-40",
											),
										)
										.attrs({
											type: "button",
											"aria-pressed": picked ? "true" : "false",
											"aria-disabled": locked ? "true" : "false",
											"aria-label": symbol.label,
										})
										.on("click", DiskMessage.ToggledSymbol({ symbolId: symbol.id }))
										.children(
											FloppySymbol(h, symbol, { class: cn("size-11 sm:size-13") }),
											picked &&
												h.span
													.class(
														cn(
															"absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs",
														),
													)
													.attr("aria-hidden", "true")
													.children(Icon(h, Check, cn("size-2.5 stroke-[3]"))),
										)
								}),
							),
					),
				h.div.class(cn("flex justify-center")).children(
					SolverResetButton(h)
						.on("click", DiskMessage.PressedReset())
						.disabled(selected.length === 0),
				),
				isFull(selected) && InsertionOrders(h, diskInsertionOrders(selected)),
			),
		),
})

const InsertionOrders = <M>(
	h: HtmlTypes.H<M>,
	orders: ReadonlyArray<ReadonlyArray<TbfbDiskSymbolId>>,
) => {
	if (orders.length === 0) {
		return SolverResult(h, {
			tone: "warning",
			label: "No Match",
			content: SolverPrompt(h, { class: cn("text-warning-foreground") }).children(
				"Double-check the symbols on your disks. No path contains all four of them.",
			),
		})
	}

	return SolverResult(h, {
		tone: "solved",
		label: orders.length === 1 ? "Insertion Order" : "Matching Orders",
		content: h.div.class(cn("space-y-3")).children(
			SolverPrompt(h, { class: cn("text-foreground/90") }).children(
				orders.length === 1
					? "Insert the disks from left to right."
					: "These symbols match more than one order. A symbol may have been misread.",
			),
			h.ul.class(cn("list-none space-y-2.5 pl-0")).children(
				...Arr.map(orders, order =>
					h.li.children(
						h.div.class(cn("flex flex-wrap items-center justify-center gap-1.5 sm:gap-2")).children(
							...Arr.flatMap(order, (id, step) => {
								const symbol = getTbfbDiskSymbol(id)

								return [
									h.div
										.class(
											cn(
												"relative flex size-12 items-center justify-center rounded-lg bg-disk-face text-disk shadow-xs ring-1 ring-foreground/10",
											),
										)
										.attr("title", symbol.label)
										.children(
											h.span
												.class(
													cn(
														"absolute -top-1.5 -left-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground tabular-nums shadow-xs",
													),
												)
												.attr("aria-hidden", "true")
												.children(String(step + 1)),
											FloppySymbol(h, symbol, { class: cn("size-8") }),
											h.span.class(cn("sr-only")).children(symbol.label),
										),
									step < order.length - 1 &&
										Icon(h, ChevronRight, cn("size-4 shrink-0 text-muted-foreground/70")),
								]
							}),
						),
					),
				),
			),
		),
	})
}

const FloppySymbol = <M>(
	h: HtmlTypes.H<M>,
	{ paths }: Pick<TbfbDiskSymbol, "paths">,
	{ class: className }: Styled,
) =>
	h.svg
		.class(className ?? "")
		.attrs({
			xmlns: "http://www.w3.org/2000/svg",
			viewBox: "0 0 62 62",
			fill: "currentColor",
			role: "img",
			"aria-hidden": "true",
		})
		.children(...Arr.map(paths, d => h.path.attr("d", d)))
