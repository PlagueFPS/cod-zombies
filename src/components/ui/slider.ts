import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Option, pipe } from "effect"
import { Slider as SliderPrimitive } from "effect/ui/kit"

interface SliderOptions<M> extends Styled {
	/** For its label's `for`. */
	readonly id: string
	readonly value: number
	readonly min: number
	readonly max: number
	readonly step: number
	readonly onMove: (value: number) => M
}

/** A slider with one thumb. A `Label` with its `id` names it. */
export const Slider = <M>(
	h: Html.H<M>,
	{ id, value, min, max, step, onMove, class: className }: SliderOptions<M>,
) =>
	SliderPrimitive(h, {
		key: id,
		props: { value, min, max, step },
		onEmit: {
			Moved: moved =>
				pipe(moved.value, Arr.ensure, Arr.head, Option.map(onMove), Option.getOrUndefined),
			Committed: () => undefined,
		},
		view: slider =>
			slider
				.root(h.div.class(cn("w-full", className)))
				.attr("data-slot", "slider")
				.children(
					slider
						.control(
							h.div.class(cn("relative flex h-3 w-full touch-none items-center select-none")),
						)
						.children(
							slider
								.track(
									h.div.class(cn("relative h-1 w-full grow overflow-hidden rounded-full bg-muted")),
								)
								.attr("data-slot", "slider-track")
								.children(
									slider
										.indicator(h.div.class(cn("h-full w-(--slider-indicator-size) bg-primary")))
										.attr("data-slot", "slider-range"),
								),
							// Half a thumb in from each end, so the thumb stays inside the track.
							h.div.class(cn("absolute inset-x-1.5 inset-y-0")).children(
								slider
									.thumb({
										element: h.div.class(
											cn(
												"absolute left-(--slider-thumb-position) size-3 -translate-x-1/2 rounded-full border border-ring bg-white ring-ring/50 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-[3px] has-focus-visible:ring-[3px] data-dragging:ring-[3px]",
											),
										),
										input: h.input.attr("id", id),
									})
									.attr("data-slot", "slider-thumb"),
							),
						),
				),
	})
