import { Effect, Schema } from "effect"
import { Command, Component, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Menu } from "lucide"
import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog-trigger"

/** The drawer loads with the first open, or as the pointer or focus reaches the button. */
const MobileMenu = Component.lazy("MobileMenu", () =>
	import("./mobile-menu").then(module => module.MobileMenu),
)

const PreloadMenu = Command.make("PreloadMenu", {}, () =>
	Effect.tryPromise(() => MobileMenu.preload()).pipe(Effect.ignore),
)

const MobileNavMessage = UiSchema.TaggedEnum({
	Toggled: { open: Schema.Boolean },
	/** The pointer or focus reached the button, so the drawer is likely needed next. */
	ApproachedButton: {},
})

/** The phone menu's button. The drawer joins the page on the first open and stays. */
export const MobileNav = Html.component({
	name: "MobileNav",
	props: Schema.Struct({ path: Schema.String }),
	model: Schema.Struct({ open: Schema.Boolean, opened: Schema.Boolean }),
	message: MobileNavMessage,
	restore: false,
}).make({
	init: () => ({ open: false, opened: false }),
	update: {
		Toggled: ($, { open }) => $.evolve({ open, opened: $.model.opened || open }),
		ApproachedButton: $ => $.run(PreloadMenu.make().pipe(Command.asNoop)),
	},
	view: (h, { open, opened }) => {
		const drawerId = h.id("menu")

		return h.div.class("contents").children(
			DialogTrigger(
				Button(h, { variant: "ghost", size: "icon" })
					.on("pointerenter", MobileNavMessage.ApproachedButton())
					.on("focus", MobileNavMessage.ApproachedButton()),
				{ open, popupId: drawerId, onPress: MobileNavMessage.Toggled({ open: true }) },
			)
				.attr("aria-label", "Toggle Nav")
				.children(Icon(h, Menu, "size-6 text-muted-foreground")),
			opened &&
				MobileMenu(h, {
					props: { open, id: drawerId, path: h.props.path },
					onEmit: { RequestedClose: () => MobileNavMessage.Toggled({ open: false }) },
				}),
		)
	},
})
