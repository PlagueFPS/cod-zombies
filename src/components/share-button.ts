import { cn } from "cn"
import { Array as Arr, Effect, Schema, Stream } from "effect"
import { Command, Component, Mount, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { Link2 } from "lucide"
import {
	COPY_SWAP,
	COPY_SWAP_HIDDEN,
	CopyStatus,
	CopyStatusIcon,
	copyStatusClass,
	CopyText,
} from "@/components/copy-feedback"
import { shortcutLabel } from "@/components/shortcut"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip } from "@/components/ui/tooltip"

const Message = UiSchema.TaggedEnum({
	PressedCopy: {},
	ChangedStatus: { status: CopyStatus },
})

const label = {
	idle: "Copy URL",
	copied: "Copied URL",
	failed: "Couldn't copy",
} satisfies Record<CopyStatus, string>

const announcement = {
	idle: "",
	copied: "URL copied",
	failed: "Couldn't copy the URL",
} satisfies Record<CopyStatus, string>

/** Keeps the box as wide as the label it shows, so its width glides and the icon beside it slides along. */
const HugLabel = Mount.makeStream(
	"HugLabel",
	{ args: { status: CopyStatus } },
	(box: HTMLElement, { status }, changes) => {
		const hug = (status: CopyStatus) => {
			const shown = box.querySelector<HTMLElement>(`[data-label=${status}]`)

			if (shown !== null) box.style.width = `${shown.offsetWidth}px`
		}

		return Stream.fromEffect(Effect.promise(() => document.fonts.ready)).pipe(
			Stream.map(() => status),
			Stream.concat(Stream.map(changes, ({ status }) => status)),
			Stream.tap(status => Effect.sync(() => hug(status))),
			Stream.drain,
		)
	},
)

const SHORTCUT = "Mod+Shift+C"

/** Copies the page's address. The icon and label swap to show the result. */
export const ShareButton = Html.component({
	name: "ShareButton",
	props: Schema.Struct({ url: Schema.String, class: Schema.optionalKey(Schema.String) }),
	model: CopyStatus,
	message: Message,
	restore: false,
})
	.make({
		init: () => "idle",
		update: {
			PressedCopy: $ =>
				$.run(
					CopyText.make({ text: $.props.url }).pipe(
						Command.map(status => Message.ChangedStatus({ status })),
					),
				),
			ChangedStatus: (_, { status }) => status,
		},
		subscriptions: () => [
			HtmlSubscription.shortcuts([
				{ key: "C", mod: true, shift: true, message: Message.PressedCopy() },
			]),
		],
		view: (h, status) =>
			h.div.class("contents").children(
				h.span.class("sr-only").attr("role", "status").children(announcement[status]),
				Tooltip(h, {
					trigger: Button(h, {
						variant: "ghost",
						size: "sm",
						class: cn(
							"flex items-center gap-1 pl-0 text-muted-foreground hover:bg-transparent dark:hover:bg-transparent",
							h.props.class,
							copyStatusClass(status),
						),
					})
						.attr("aria-label", `Copy URL. Keyboard shortcut: ${shortcutLabel(SHORTCUT)}`)
						.on("click", Message.PressedCopy())
						.children(
							CopyStatusIcon(h, { status, icon: Link2, class: "size-4" }),
							// Until it is measured, the idle label in the flow gives the box its width.
							h.span
								.class(
									"relative inline-block text-left transition-[width] duration-200 ease-out motion-reduce:transition-none",
								)
								.onMount(HugLabel({ status }))
								.children(
									...Arr.map(CopyStatus.literals, key =>
										h.span
											.class(
												cn(
													COPY_SWAP,
													"whitespace-nowrap",
													key === "idle" ? "inline-block" : "absolute top-0 left-0",
													status !== key && COPY_SWAP_HIDDEN,
												),
											)
											.attrs({
												"data-label": key,
												"aria-hidden": status === key ? "false" : "true",
											})
											.children(label[key]),
									),
								),
						),
					content: TooltipShortcut(h, { keys: SHORTCUT }),
				}),
			),
	})
	.pipe(Component.provide(CopyText.layer))
