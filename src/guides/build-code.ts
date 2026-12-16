import { cn } from "cn"
import { Schema } from "effect"
import { Command, Component, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Copy } from "lucide"
import { CopyStatus, CopyStatusIcon, copyStatusClass, CopyText } from "@/components/copy-feedback"
import { Button } from "@/components/ui/button"

const Message = UiSchema.TaggedEnum({
	PressedCopy: {},
	ChangedStatus: { status: CopyStatus },
})

const announcement = {
	idle: "",
	copied: "Build code copied",
	failed: "Couldn't copy the build code",
} satisfies Record<CopyStatus, string>

export const BuildCode = Html.component({
	name: "BuildCode",
	props: Schema.Struct({ code: Schema.String }),
	model: Schema.Struct({ status: CopyStatus }),
	message: Message,
	restore: false,
})
	.make({
		init: () => ({ status: "idle" }),
		update: {
			PressedCopy: $ =>
				$.run(
					CopyText.make({ text: $.props.code }).pipe(
						Command.map(status => Message.ChangedStatus({ status })),
					),
				),
			ChangedStatus: ($, { status }) => $.evolve({ status }),
		},
		view: (h, { status }) =>
			h.div
				.class(
					"mx-4 mt-3 flex items-center gap-2 rounded-lg bg-muted/50 py-1.5 pr-1.5 pl-3 ring-1 ring-foreground/5",
				)
				.children(
					h.code
						.class("min-w-0 flex-1 truncate font-mono text-xs font-semibold text-foreground")
						.children(h.props.code),
					Button(h, {
						variant: "ghost",
						size: "sm",
						class: cn(
							// The hit area grows to 44px on touch without changing the button's size.
							"relative h-7 w-7 rounded-md p-0 text-muted-foreground hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2",
							copyStatusClass(status),
						),
					})
						.attr("aria-label", "Copy build code")
						.on("click", Message.PressedCopy())
						.children(CopyStatusIcon(h, { status, icon: Copy, class: "size-3.5" })),
					h.span.class("sr-only").attr("role", "status").children(announcement[status]),
				),
	})
	.pipe(Component.provide(CopyText.layer))
