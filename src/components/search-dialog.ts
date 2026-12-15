import { Effect, Schema } from "effect"
import { Command, Component, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { Search } from "lucide"
import { Icon } from "@/components/icon"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog-trigger"

/** The dialog loads with the first open, or as the pointer or focus reaches the button. */
const SearchPopup = Component.lazy("SearchPopup", () =>
	import("./search-popup").then(module => module.SearchPopup),
)

// The results load beside the dialog rather than inside it, so the dialog shows without waiting for them.
const PreloadSearch = Command.make("PreloadSearch", {}, () =>
	Effect.tryPromise(() =>
		Promise.all([SearchPopup.preload(), import("../utils/search-items")]),
	).pipe(Effect.ignore),
)

const SearchMessage = UiSchema.TaggedEnum({
	Toggled: { open: Schema.Boolean },
	/** The pointer or focus reached the button, so the dialog is likely needed next. */
	ApproachedButton: {},
})

/** The header's search button. The dialog joins the page on the first open and stays. */
export const SearchDialog = Html.component({
	name: "SearchDialog",
	model: Schema.Struct({ open: Schema.Boolean, opened: Schema.Boolean }),
	message: SearchMessage,
	restore: false,
}).make({
	init: () => ({ open: false, opened: false }),
	update: {
		Toggled: ($, { open }) => {
			const toggled = $.evolve({ open, opened: $.model.opened || open })

			return open && !$.model.opened
				? toggled.run(PreloadSearch.make().pipe(Command.asNoop))
				: toggled
		},
		ApproachedButton: $ => $.run(PreloadSearch.make().pipe(Command.asNoop)),
	},
	subscriptions: ({ model }) => [
		HtmlSubscription.shortcuts([
			{
				key: "k",
				mod: true,
				whileTyping: true,
				whileModal: model.open,
				message: SearchMessage.Toggled({ open: !model.open }),
			},
		]),
	],
	view: (h, { open, opened }) => {
		const popupId = h.id("search")

		return h.div.class("flex w-fit animate-fade-in items-center justify-center").children(
			DialogTrigger(
				Button(h, {
					variant: "outline",
					size: "sm",
					class: "relative gap-x-2 rounded-sm text-xs text-muted-foreground",
				})
					.on("pointerenter", SearchMessage.ApproachedButton())
					.on("focus", SearchMessage.ApproachedButton()),
				{ open, popupId, onPress: SearchMessage.Toggled({ open: true }) },
			).children(
				Icon(h, Search, "size-5"),
				h.span.class("mr-auto text-sm").children("Search"),
				Shortcut(h, { keys: "Mod+K" }),
			),
			opened &&
				SearchPopup(h, {
					props: { open, id: popupId },
					onEmit: { RequestedClose: () => SearchMessage.Toggled({ open: false }) },
				}),
		)
	},
})
