import type { Styled } from "@/types/ui"
import type { Slot } from "@/types/ui"
import { cn } from "cn"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Popover } from "effect/ui/kit"
import { TooltipEyebrow } from "@/components/tooltip-eyebrow"

const Message = UiSchema.TaggedEnum({ Toggled: { open: Schema.Boolean } })

/** The kit's popover, which remembers for itself whether it is open. */
const SelfOpeningPopover = Html.component({
	name: "InfoTooltip",
	model: Schema.Boolean,
	message: Message,
	restore: false,
}).make({
	init: () => false,
	update: (_, { open }) => open,
	parts: (p, open) =>
		p.child(Popover, {
			props: {
				open,
				side: "bottom",
				sideOffset: 4,
				// Clear of the 64px sticky header and the screen edges; the popup flips or shifts to fit.
				collisionPadding: { top: 72, right: 8, bottom: 8, left: 8 },
			},
			onEmit: {
				RequestedOpen: () => Message.Toggled({ open: true }),
				RequestedClose: () => Message.Toggled({ open: false }),
				Settled: () => undefined,
			},
			parts: popover => popover,
		}),
})

interface InfoTooltipOptions<M> extends Styled {
	/** The line above the content, and the card's name for screen readers. */
	readonly label: string
	readonly content: string
	readonly trigger: Slot<M>
}

/** A detail behind a line of text. It's a popover, as a tooltip never opens on tap. `class` styles the text that opens it. */
export const InfoTooltip = <M>(
	h: Html.H<M>,
	{ label, content, trigger, class: className }: InfoTooltipOptions<M>,
) =>
	SelfOpeningPopover(h, {
		view: popover =>
			h.div.class(cn("contents")).children(
				popover
					.trigger({
						element: h.button.class(
							cn(
								"inline-flex cursor-help items-center gap-1 rounded-sm text-left text-sm text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
								className,
							),
						),
						openOnHover: true,
						delay: 300,
					})
					.children(trigger),
				popover.portal(h.div.class(cn("dialog-layer")))?.children(
					popover.positioner(h.div.class(cn("isolate z-50 popup-layer"))).children(
						popover
							.popup(
								h.div.class(
									cn(
										"z-50 flex max-h-(--available-height) w-max max-w-72 origin-(--transform-origin) flex-col gap-1 overflow-y-auto rounded-xl bg-popover px-4 py-3 text-sm text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-hidden duration-100 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
									),
								),
							)
							.attr("aria-label", label)
							.children(
								TooltipEyebrow(h, [{ text: label, class: cn("text-muted-foreground") }]),
								h.p.class(cn("text-[13px] leading-5 text-pretty")).children(content),
							),
					),
				),
			),
	})
