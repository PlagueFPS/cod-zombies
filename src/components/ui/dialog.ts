import type { Styled } from "@/types/ui"
import type { Slot } from "@/types/ui"
import type { Scope } from "effect"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Dialog as DialogPrimitive } from "effect/ui/kit"
import { X } from "lucide"
import { Icon } from "@/components/icons/icon"
import { Button } from "@/components/ui/button"

export interface DialogOptions<M> extends Styled {
	/** Tells apart the dialogs one view draws. */
	readonly key?: string
	readonly open: boolean
	readonly onToggle: (open: boolean) => M
	/** Pairs the dialog with triggers drawn elsewhere, as their `popupId`. */
	readonly id?: string
	/** The `id` of the trigger it is open for, which gets focus back. */
	readonly triggerId?: string | null
	/** The button that opens the dialog, when it has one of its own. */
	readonly trigger?: Html.Element<M, Scope.Scope, any, any, "button">
	readonly title: string
	readonly description?: string
	/** Keeps the title for screen readers only. */
	readonly hideTitle?: boolean
	readonly hideDescription?: boolean
	/** Leaves out the corner button, for a dialog whose content closes it. */
	readonly hideClose?: boolean
	readonly backdropClass?: string
	readonly content?: Slot<M>
	/** Content that takes focus itself as the dialog opens, rather than the first button in it. */
	readonly focused?: Html.Element<M, Scope.Scope, any, any, "div">
}

/** A box in the middle of the screen, over the dimmed page. `class` styles the box. */
export const Dialog = <M>(
	h: Html.H<M>,
	{
		key,
		id,
		open,
		triggerId,
		onToggle,
		trigger,
		title,
		description,
		hideTitle = false,
		hideDescription = false,
		hideClose = false,
		backdropClass,
		content,
		focused,
		class: className,
	}: DialogOptions<M>,
) =>
	DialogPrimitive(h, {
		key,
		props: { open, id, triggerId },
		onEmit: {
			RequestedOpen: () => onToggle(true),
			RequestedClose: () => onToggle(false),
			Settled: () => undefined,
		},
		view: dialog => {
			const heading = dialog
				.title(h.h2.class(cn(hideTitle ? "sr-only" : "text-base leading-none font-medium")))
				.children(title)

			const details =
				description !== undefined &&
				dialog
					.description(
						h.p.class(
							cn(
								hideDescription
									? "sr-only"
									: "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
							),
						),
					)
					.children(description)

			return h.div.class(cn("contents")).children(
				trigger !== undefined && dialog.trigger(trigger),
				dialog.portal(h.div.class(cn("dialog-layer")))?.children(
					dialog.backdrop(
						h.div.class(
							cn(
								"fixed inset-0 isolate z-50 bg-black/10 duration-100 data-closed:animate-out data-closed:fade-out-0 data-open:animate-in data-open:fade-in-0 supports-backdrop-filter:backdrop-blur-xs",
								backdropClass,
							),
						),
					),
					dialog
						.popup(
							h.div.class(
								cn(
									"fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-background p-4 text-sm ring-1 ring-foreground/10 duration-100 ease-out outline-none data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 sm:max-w-sm",
									className,
								),
							),
						)
						.children(
							hideTitle && (hideDescription || description === undefined)
								? [heading, details]
								: h.div.class(cn("flex flex-col gap-2")).children(heading, details),
							content,
							focused !== undefined && dialog.initialFocus(focused.attr("tabindex", "-1")),
							!hideClose &&
								dialog
									.close(
										Button(h, {
											variant: "ghost",
											size: "icon-sm",
											class: cn("absolute top-2 right-2"),
										}),
									)
									.children(Icon(h, X), h.span.class(cn("sr-only")).children("Close")),
						),
				),
			)
		},
	})
