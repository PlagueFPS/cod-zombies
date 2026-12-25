import { cn } from "cn"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Drawer } from "effect/ui/kit"
import { mapConfigs } from "@/map/map-config-query"
import { MapRoute } from "@/map/toggle-filter"
import { MapSidebar } from "@/map/ui/map-sidebar"

export const MapDrawerEvents = UiSchema.TaggedEnum({ RequestedClose: {} })

export const MapDrawer = Html.component({
	name: "MapDrawer",
	props: Schema.Struct({ open: Schema.Boolean, route: MapRoute, config: mapConfigs.schema }),
	model: Schema.Struct({}),
	message: MapDrawerEvents,
	events: MapDrawerEvents,
	restore: false,
}).make({
	init: () => ({}),
	update: { RequestedClose: $ => $.emit(MapDrawerEvents.RequestedClose()) },
	view: h => {
		const { open, route, config } = h.props

		return Drawer(h, {
			key: "over",
			props: { open, swipeDirection: "left" },
			onEmit: {
				RequestedOpen: () => undefined,
				RequestedClose: () => MapDrawerEvents.RequestedClose(),
				Settled: () => undefined,
				Snapped: () => undefined,
			},
			view: drawer =>
				h.div.class(cn("contents")).children(
					drawer.portal(h.div.class(cn("dialog-layer")))?.children(
						drawer.backdrop(
							h.div.class(
								cn(
									"fixed inset-0 z-50 bg-black/10 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs",
								),
							),
						),
						drawer.viewport(h.div.class(cn("fixed inset-0 z-50 flex"))).children(
							drawer
								.popup(
									h.div.class(
										cn(
											"h-full w-3/4 [transform:translateX(var(--drawer-swipe-movement-x,0px))] border-r bg-background text-sm shadow-lg transition-transform duration-300 ease-drawer data-ending-style:[transform:translateX(-100%)] data-ending-style:duration-200 data-starting-style:[transform:translateX(-100%)] data-swiping:duration-0 data-swiping:select-none motion-reduce:transition-opacity motion-reduce:data-ending-style:[transform:none] motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:[transform:none] motion-reduce:data-starting-style:opacity-0 sm:max-w-sm",
										),
									),
								)
								.children(
									drawer.title(h.h2.class(cn("sr-only"))).children("Map"),
									MapSidebar(h, {
										key: "sidebar",
										props: { route, config },
										onEmit: { RequestedClose: () => MapDrawerEvents.RequestedClose() },
									}),
								),
						),
					),
				),
		})
	},
})
