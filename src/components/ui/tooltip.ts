import type { Slot } from "@/types/ui"
import type { Scope } from "effect"
import { cn } from "cn"
import { Schema, Struct } from "effect"
import { Html } from "effect/ui/html"
import { Tooltip as TooltipPrimitive, TooltipEvents, TooltipProps } from "effect/ui/kit"

/** The kit's tooltip, which remembers for itself whether it is open. */
const SelfOpeningTooltip = Html.component({
	name: "Tooltip",
	props: Schema.Struct(Struct.omit(TooltipProps.fields, ["open"])),
	model: Schema.Struct({ open: Schema.Boolean }),
	message: TooltipEvents,
	restore: false,
}).make({
	init: () => ({ open: false }),
	update: {
		RequestedOpen: $ => $.evolve({ open: true }),
		RequestedClose: $ => $.evolve({ open: false }),
	},
	parts: (p, { open }) =>
		p.child(TooltipPrimitive, {
			props: { ...p.props, open },
			onEmit: event => event,
			parts: tooltip => tooltip,
		}),
})

/** The same surface as the guide tips' cards, sized for a few words. */
const popupClass = cn(
	"z-50 w-fit max-w-xs origin-(--transform-origin) rounded-lg bg-popover px-3 py-1.5 text-xs font-medium text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-150 ease-out data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-instant:animate-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
)

interface TooltipOptions<M> {
	/** Tells apart the tooltips one view draws. */
	readonly key?: string
	readonly side?: "top" | "bottom" | "left" | "right"
	readonly trigger: Html.Element<M, Scope.Scope, any, any, "button" | "a">
	readonly content: Slot<M>
}

/** A short label for its trigger. `TooltipProvider` around the page makes its neighbours open at once while one is open. */
export const Tooltip = <M>(
	h: Html.H<M>,
	{ key, side = "top", trigger, content }: TooltipOptions<M>,
) =>
	SelfOpeningTooltip(h, {
		key,
		props: { delay: 300, side, sideOffset: 6 },
		view: tooltip =>
			h.div
				.class(cn("contents"))
				.children(
					tooltip.trigger(trigger),
					tooltip
						.positioner(h.div.class(cn("isolate z-50 popup-layer")))
						.children(
							tooltip
								.popup(h.div.class(popupClass))
								.attr("data-slot", "tooltip-content")
								.children(content),
						),
				),
	})
