import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { Dot } from "@/components/guide-eyebrow"

/** The line above a tooltip's content: its rarity, type or kind, each in its own tone. */
export const TooltipEyebrow = <M>(
	h: Html.H<M>,
	labels: ReadonlyArray<{ readonly text: string; readonly class: string }>,
) =>
	h.div
		.class(
			cn(
				"flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-4 font-semibold tracking-[0.08em] uppercase",
			),
		)
		.children(
			...Arr.flatMap(labels, (label, index) => [
				index > 0 && Dot(h, { caps: true }),
				h.span.class(label.class).children(label.text),
			]),
		)
