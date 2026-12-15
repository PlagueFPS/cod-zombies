import { Effect, Schema } from "effect"
import { Command, Component, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { Search } from "lucide"
import { Icon } from "@/components/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog-trigger"
import { Tooltip } from "@/components/ui/tooltip"
import { mapConfigs } from "@/map/map-config-query"
import { MapRoute } from "@/map/toggle-filter"

/** How the button was pressed, as the kit's `DialogInteraction`, which loads with the popup. */
export const PressMethod = Schema.Literals(["mouse", "touch", "pen", "keyboard"])

/** The popup, with the list and its filter, loads with the first open, or as the pointer or focus reaches the button. */
const MapSearchPopup = Component.lazy("MapSearchPopup", () =>
	import("./map-search-popup").then(module => module.MapSearchPopup),
)

const PreloadSearch = Command.make("PreloadMapSearch", {}, () =>
	Effect.tryPromise(() => MapSearchPopup.preload()).pipe(Effect.ignore),
)

/** What the search asks of the page: to show an area, or to open a marker. */
export const MapSearchEvents = UiSchema.TaggedEnum({ Picked: { key: Schema.String } })

const Message = UiSchema.TaggedEnum({
	PressedButton: { method: PressMethod },
	PressedShortcut: {},
	/** The pointer or focus reached the button, so the popup is likely needed next. */
	ApproachedButton: {},
	RequestedClose: {},
	Chose: {},
	Picked: { key: Schema.String },
})

/** The button over the map that searches its areas and markers. The popup joins the page on the first open and stays. */
export const MapSearch = Html.component({
	name: "MapSearch",
	props: Schema.Struct({
		route: MapRoute,
		config: mapConfigs.schema,
		/** For the button. */
		class: Schema.optionalKey(Schema.String),
	}),
	model: Schema.Struct({
		open: Schema.Boolean,
		opened: Schema.Boolean,
		/** A key and a pick open and close it at once. A press scales it out of the button. */
		instant: Schema.Boolean,
		method: Schema.NullOr(PressMethod),
	}),
	message: Message,
	events: MapSearchEvents,
	restore: false,
}).make({
	init: () => ({ open: false, opened: false, instant: false, method: null }),
	update: {
		// The button closes the popup it opened. From the keyboard, it skips the scale, as the kit's own trigger does.
		PressedButton: ($, { method }) =>
			$.evolve({
				open: !$.model.open,
				opened: true,
				instant: method === "keyboard",
				method: $.model.open ? null : method,
			}),
		PressedShortcut: $ => $.evolve({ open: true, opened: true, instant: true, method: null }),
		ApproachedButton: $ => $.run(PreloadSearch.make().pipe(Command.asNoop)),
		RequestedClose: $ => $.evolve({ open: false }),
		Chose: $ => $.evolve({ open: false, instant: true }),
		Picked: ($, { key }) => $.emit(MapSearchEvents.Picked({ key })),
	},
	subscriptions: () => [
		HtmlSubscription.shortcuts([{ key: "/", message: Message.PressedShortcut() }]),
	],
	view: (h, { open, opened, instant, method }) => {
		const popupId = h.id("search")
		const triggerId = h.id("search-button")

		return h.div.class("contents").children(
			Tooltip(h, {
				key: "search",
				side: "right",
				trigger: DialogTrigger(
					Button(h, { variant: "outline", size: "icon-lg", class: h.props.class })
						.attrs({ id: triggerId, "aria-label": "Search the map", "aria-keyshortcuts": "/" })
						.on("pointerenter", Message.ApproachedButton())
						.on("focus", Message.ApproachedButton()),
					{
						open,
						popupId,
						onPress: ({ pointerType }) =>
							Message.PressedButton({ method: pointerType === "" ? "keyboard" : pointerType }),
					},
				).children(Icon(h, Search, "size-4")),
				content: TooltipShortcut(h, { label: "Search the map", keys: "/" }),
			}),
			opened &&
				MapSearchPopup(h, {
					props: {
						route: h.props.route,
						config: h.props.config,
						open,
						id: popupId,
						triggerId,
						instant,
						openMethod: method,
					},
					onEmit: {
						RequestedClose: () => Message.RequestedClose(),
						Chose: () => Message.Chose(),
						Picked: ({ key }) => Message.Picked({ key }),
					},
				}),
		)
	},
})
