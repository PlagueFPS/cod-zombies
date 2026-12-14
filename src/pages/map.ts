import type { MapConfig, MapConfigLayer } from "@/data/interactive-map"
import { cn } from "cn"
import { Array as Arr, Option, Schema } from "effect"
import { Component, Mount, UiSchema } from "effect/ui"
import { Html, HtmlHead, HtmlSubscription } from "effect/ui/html"
import { Drawer } from "effect/ui/kit"
import { PanelLeftOpen } from "lucide"
import { Footer } from "@/components/footer"
import { Icon } from "@/components/icon"
import { LoadState } from "@/components/load-state"
import { NotFound } from "@/components/not-found"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip } from "@/components/ui/tooltip"
import { getInteractiveMapByKey } from "@/data/interactive-map"
import { DriveMap, MapEvent, Reveal } from "@/map/drive-map"
import { isShown } from "@/map/filters"
import { MapControls } from "@/map/map-controls"
import { areaBoxOf, MapPins } from "@/map/map-pins"
import { makeMapSearch } from "@/map/map-search"
import { makeMapSidebar } from "@/map/map-sidebar"
import { MarkerPopup } from "@/map/marker-popup"
import { findLayer } from "@/map/markers"
import { isLabel, placesOf } from "@/map/places"
import { DEFAULT_SETTINGS, MapSettings, previewOf, SavedSettings } from "@/map/settings"
import { SettingsPanel, SettingsTab } from "@/map/settings-panel"
import { SidebarOpen } from "@/map/sidebar-state"
import { placeholderUrl, tileKey, tileSetOf, tilesIn, tileStyle, tileUrl } from "@/map/tiles"
import { MapRoute, ToggleFilter } from "@/map/toggle-filter"
import { MapView, scaleOf, viewStyle } from "@/map/view"
import { notFoundHead, pageHead } from "@/page-head"
import { isComingSoon } from "@/utils/content-state"
import { capitalize } from "@/utils/shared-functions"

const HELP_ID = "map-keyboard-help"

/** The sidebar sits beside the map from this width, and slides over it below. */
export const WIDE = "(min-width: 48rem)"

/** A button in the stack at the map's top left, which draws the border around them. */
const STACKED_BUTTON = "h-8.75 w-full rounded-none border-0 focus-visible:ring-inset"

/** How close to a zoom limit counts as at it. A pinch lands near a limit but rarely on it. */
const ZOOM_SLACK = 1e-3

/** Where a layer's map is. Each layer starts over with the whole map. */
const Canvas = Schema.Struct({
	layerId: Schema.String,
	/** Null for the whole map fitted, which the server draws before the screen is measured. */
	view: Schema.NullOr(MapView),
	/** The zoom that fits the whole map on this screen, null until the map measures it. */
	minZoom: Schema.NullOr(Schema.Finite),
	openPlace: Schema.NullOr(Schema.String),
	/** The last search result picked, for the map to move to. */
	reveal: Schema.NullOr(Reveal),
})

const canvasFor = (layer: MapConfigLayer, canvas: typeof Canvas.Type): typeof Canvas.Type =>
	canvas.layerId === layer.id
		? canvas
		: { layerId: layer.id, view: null, minZoom: null, openPlace: null, reveal: null }

const MapMessage = UiSchema.TaggedEnum({
	SettledView: { view: MapView, minZoom: Schema.Finite },
	OpenedPlace: { key: Schema.NullOr(Schema.String) },
	ClosedPlace: {},
	ChangedWidth: { wide: Schema.Boolean },
	ToggledSidebar: { open: Schema.Boolean, instant: Schema.Boolean },
	PressedSidebarShortcut: {},
	PickedResult: { key: Schema.String },
	OpenedSettings: {},
	SelectedSettingsTab: { tab: SettingsTab },
	ChangedDraft: { draft: MapSettings },
	CanceledSettings: {},
	SavedDraft: {},
})

/** The picture under the pins: a blurry stand-in under 1 KB, the first level, and the sharper tiles. */
const Stage = <M>(h: Html.H<M>, { tiles }: MapConfigLayer) => {
	const set = tileSetOf(tiles)
	const picture = (src: string) => h.img.attrs({ src, alt: "", draggable: "false" })

	return h.div.attr("data-slot", "map-stage").children(
		picture(placeholderUrl(tiles, set.version)).attr("data-slot", "map-placeholder"),
		h.div.attr("data-slot", "map-base").children(
			...Arr.map(tilesIn(set, 0), tile =>
				picture(tileUrl(tiles, set.version, tile))
					.key(tileKey(tile))
					.attrs({
						"data-fade": "",
						fetchpriority: "high",
						style: tileStyle(set, tile),
					})
					.onMount(LoadState()),
			),
		),
		h.div.attr("data-slot", "map-tiles"),
	)
}

/** An interactive map's page. Each map has a page of its own, so a visit loads only its markers. */
export const makeMapPage = (mapId: string, config: MapConfig) => {
	const { layers } = config
	const MapSidebar = makeMapSidebar(mapId, config)
	const MapSearch = makeMapSearch(config)
	const map = Option.filter(getInteractiveMapByKey(mapId), map => !isComingSoon(map.state))
	const layerOf = (route: MapRoute) => findLayer(layers, route.search.layer)
	const pageName = `${Option.match(map, { onNone: () => mapId, onSome: map => map.title })} Interactive Map`

	return Html.component({
		name: "MapPage",
		props: Schema.Struct({ route: MapRoute }),
		model: Schema.Struct({
			canvas: Canvas,
			/** Null until the browser answers. The server draws the sidebar, and CSS hides it on a phone. */
			wide: Schema.NullOr(Schema.Boolean),
			/** Whether a phone's sidebar is open over the map. */
			drawer: Schema.Boolean,
			/** A shortcut opens and closes the sidebar at once, and a press slides it. */
			instant: Schema.Boolean,
			settingsOpen: Schema.Boolean,
			settingsTab: SettingsTab,
			draft: MapSettings,
		}),
		message: MapMessage,
		reads: { settings: SavedSettings, sidebarOpen: SidebarOpen },
		restore: false,
	})
		.make({
			init: () => ({
				canvas: { layerId: "", view: null, minZoom: null, openPlace: null, reveal: null },
				wide: null,
				drawer: false,
				instant: false,
				settingsOpen: false,
				settingsTab: "Markers" as const,
				draft: DEFAULT_SETTINGS,
			}),
			update: ($, message) => {
				const { model, props, reads } = $
				const layer = Option.getOrElse(layerOf(props.route), () => layers[0])
				const canvas = canvasFor(layer, model.canvas)

				const move = (patch: Partial<typeof Canvas.Type>) =>
					$.evolve({ canvas: { ...canvas, ...patch } })

				const showSidebar = (open: boolean, instant: boolean) =>
					model.wide === false
						? $.evolve({ drawer: open })
						: $.evolve({ instant }).run(SidebarOpen.set(open))

				return MapMessage.match(message, {
					SettledView: ({ view, minZoom }) => move({ view, minZoom }),
					// The map centers the opened marker, from the view on screen.
					OpenedPlace: ({ key }) => move({ openPlace: key }),
					ClosedPlace: () => move({ openPlace: null }),
					ChangedWidth: ({ wide }) => $.evolve({ wide, drawer: false }),
					ToggledSidebar: ({ open, instant }) => showSidebar(open, instant),
					PressedSidebarShortcut: () =>
						showSidebar(model.wide === false ? !model.drawer : !reads.sidebarOpen, true),
					// An area zooms to its box. A marker opens, centered at no less than its area's zoom.
					PickedResult: ({ key }) => {
						const places = placesOf(layer)

						return Option.match(
							Arr.findFirst(places, place => place.key === key),
							{
								onNone: () => model,
								onSome: picked => {
									const size = tileSetOf(layer.tiles)

									const area = isLabel(picked)
										? picked
										: Option.getOrElse(
												Arr.findFirst(
													places,
													place => isLabel(place) && place.marker.id === picked.area,
												),
												() => picked,
											)

									return $.evolve({
										canvas: {
											...canvas,
											reveal: {
												seq: (canvas.reveal?.seq ?? 0) + 1,
												box: areaBoxOf(layer, size, area),
												at: isLabel(picked)
													? null
													: { x: picked.x * size.width, y: picked.y * size.height },
											},
											openPlace: isLabel(picked) ? null : key,
										},
									})
								},
							},
						)
					},
					OpenedSettings: () => $.evolve({ settingsOpen: true, draft: reads.settings }),
					SelectedSettingsTab: ({ tab }) => $.evolve({ settingsTab: tab }),
					ChangedDraft: ({ draft }) => $.evolve({ draft }),
					CanceledSettings: () => $.evolve({ settingsOpen: false }),
					SavedDraft: () => $.evolve({ settingsOpen: false }).run(SavedSettings.set(model.draft)),
				})
			},
			subscriptions: ({ model }) => [
				HtmlSubscription.onMediaQuery(WIDE, wide => MapMessage.ChangedWidth({ wide })),
				HtmlSubscription.shortcuts([
					{
						key: "b",
						mod: true,
						whileTyping: true,
						whileModal: model.drawer,
						message: MapMessage.PressedSidebarShortcut(),
					},
					{
						key: "?",
						whileModal: model.settingsOpen,
						message: model.settingsOpen
							? MapMessage.CanceledSettings()
							: MapMessage.OpenedSettings(),
					},
				]),
			],
			head: ({ props }) =>
				Option.match(Option.product(map, layerOf(props.route)), {
					onNone: () => notFoundHead(),
					onSome: ([{ title, description, image }]) => [
						...pageHead({
							title: `${title} Interactive Map`,
							description,
							path: `/maps/${mapId}`,
							image,
						}),
						HtmlHead.meta({ property: "og:image:width", content: "640" }),
						HtmlHead.meta({ property: "og:image:height", content: "360" }),
					],
				}),
			view: (h, model) => {
				const { route } = h.props
				const found = Option.product(map, layerOf(route))

				if (Option.isNone(found))
					// Under the header like any other page, though this one gives its screen to the map.
					return h.div.class("absolute inset-0 overflow-y-auto pt-10").children(
						NotFound(h, {
							resource: "Map",
							name: mapId,
							trail: [
								{ href: "/maps", title: "Maps" },
								{ href: `/maps/${mapId}`, title: capitalize(mapId) },
							],
						}),
						Footer(h),
					)
				const [, layer] = found.value
				const size = tileSetOf(layer.tiles)
				const { view, minZoom, openPlace, reveal } = canvasFor(layer, model.canvas)
				const saved = h.reads.settings
				const settings = model.settingsOpen ? previewOf(saved, model.draft) : saved

				const places = Arr.filter(placesOf(layer), place => isShown(route.search, place.filterId))

				const open = Option.getOrNull(Arr.findFirst(places, place => place.key === openPlace))
				const zoom = view?.zoom ?? minZoom
				const atMax = zoom !== null && zoom >= size.maxLevel - ZOOM_SLACK
				const atMin = zoom === null || (minZoom !== null && zoom <= minZoom + ZOOM_SLACK)

				// The browser draws what the server did until it answers for itself.
				const isBeside = model.wide !== false
				const sidebarOpen = model.wide === null || h.reads.sidebarOpen

				const sidebar = () =>
					MapSidebar(h, {
						key: "sidebar",
						props: { route },
						onEmit: {
							RequestedClose: () => MapMessage.ToggledSidebar({ open: false, instant: false }),
						},
					})

				const beside = h.div
					.key("beside")
					.class(
						cn(
							"relative hidden h-full shrink-0 overflow-clip transition-[width] duration-200 ease-out motion-reduce:transition-none md:block",
							sidebarOpen ? "w-72" : "w-0",
							model.instant && "transition-none",
						),
					)
					.attr("data-slot", "sidebar")
					.children(
						h.aside
							.class("absolute inset-y-0 right-0 w-72 border-r")
							.attrs({ "aria-label": "Map", inert: sidebarOpen ? undefined : "" })
							.children(sidebar()),
					)

				const over = Drawer(h, {
					key: "over",
					props: { open: model.drawer, swipeDirection: "left" },
					onEmit: {
						RequestedOpen: () => undefined,
						RequestedClose: () => MapMessage.ToggledSidebar({ open: false, instant: false }),
						Settled: () => undefined,
						Snapped: () => undefined,
					},
					view: drawer =>
						h.div
							.class("contents")
							.children(
								drawer
									.portal(h.div.class("dialog-layer"))
									?.children(
										drawer.backdrop(
											h.div.class(
												"fixed inset-0 z-50 bg-black/10 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 supports-backdrop-filter:backdrop-blur-xs",
											),
										),
										drawer
											.viewport(h.div.class("fixed inset-0 z-50 flex"))
											.children(
												drawer
													.popup(
														h.div.class(
															"h-full w-3/4 sm:max-w-sm [transform:translateX(var(--drawer-swipe-movement-x,0px))] border-r bg-background text-sm shadow-lg transition-transform duration-300 ease-drawer data-ending-style:[transform:translateX(-100%)] data-ending-style:duration-200 data-starting-style:[transform:translateX(-100%)] data-swiping:duration-0 data-swiping:select-none motion-reduce:transition-opacity motion-reduce:data-ending-style:[transform:none] motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:[transform:none] motion-reduce:data-starting-style:opacity-0",
														),
													)
													.children(drawer.title(h.h2.class("sr-only")).children("Map"), sidebar()),
											),
									),
							),
				})

				const isSidebarShown = isBeside ? sidebarOpen : model.drawer

				// As wide and tall as the map controls' buttons, which start at the same height.
				const buttons = h.div
					.class(
						"absolute top-4 left-4 z-20 w-10 overflow-clip rounded-lg border bg-background md:w-9 dark:border-input",
					)
					.attrs({ role: "group", "aria-label": "Sidebar and search" })
					.children(
						// It opens above the search as the sidebar leaves, so the search never jumps.
						h.div
							.attr("data-slot", "sidebar-opener")
							.class(
								cn(
									"grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none",
									isSidebarShown ? "md:invisible md:grid-rows-[0fr]" : "grid-rows-[1fr]",
									model.instant && "transition-none",
								),
							)
							.children(
								h.div.class("min-h-0 overflow-clip").children(
									Tooltip(h, {
										key: "sidebar-opener",
										side: "right",
										trigger: Button(h, {
											variant: "outline",
											size: "icon-lg",
											class: `${STACKED_BUTTON} border-b dark:border-input`,
										})
											.attrs({
												"aria-label": "Open Sidebar",
												"aria-expanded": "false",
												"aria-keyshortcuts": "Control+B Meta+B",
											})
											.on("click", MapMessage.ToggledSidebar({ open: true, instant: false }))
											.children(Icon(h, PanelLeftOpen, "size-4")),
										content: TooltipShortcut(h, { label: "Open Sidebar", keys: "Mod+B" }),
									}),
								),
							),
						MapSearch(h, {
							key: "search",
							props: { route, class: STACKED_BUTTON },
							onEmit: { Picked: ({ key }) => MapMessage.PickedResult({ key }) },
						}),
					)

				// Every map is dark, so the space around one is too, and reads as more of it.
				const viewport = h.div
					.key(layer.id)
					.class("dark absolute inset-0 overflow-clip bg-background outline-none")
					.attrs({
						"data-slot": "map-viewport",
						tabindex: "0",
						role: "region",
						"aria-roledescription": "map",
						"aria-label": pageName,
						"aria-describedby": HELP_ID,
						style: `${viewStyle(view, size, size.maxLevel)};--marker-opacity:${settings.opacity};--group-size:${settings.iconSize}px`,
					})
					.onMount(
						DriveMap({
							view,
							tiles: layer.tiles,
							openPlace,
							reveal,
							animateZoom: !settings.disableZoomAnimation,
							animateFlyTo: !settings.disableFlyToAnimation,
						}).pipe(
							Mount.map(
								MapEvent.$match({
									Settled: ({ view, minZoom }) => MapMessage.SettledView({ view, minZoom }),
									LeftPopup: () => MapMessage.ClosedPlace(),
								}),
							),
						),
					)
					.children(
						Stage(h, layer),
						h.div
							.attr("data-slot", "map-markers")
							.children(...MapPins(h, { layer, size, places, zoom, atMax, openPlace, settings })),
					)

				return h.div
					.class("absolute inset-0 flex")
					.attrs({ "data-slot": "map-page", "data-ready": model.wide === null ? undefined : "" })
					.children(
						isBeside ? beside : over,
						h.div.class("relative isolate h-full min-w-0 flex-1 overflow-clip").children(
							h.h1.class("sr-only").children(pageName),
							h.p
								.id(HELP_ID)
								.class("sr-only")
								.children(
									"Drag to pan, scroll or pinch to zoom. With the map focused, the arrow keys pan, plus and minus zoom, and 0 resets. To reach a marker or an area from the keyboard, press slash to search.",
								),
							buttons,
							viewport,
							MapControls(h, {
								atMin,
								atMax,
								panButtons: settings.panButtons,
								onSettings: MapMessage.OpenedSettings(),
							}),
							h.p
								.class("sr-only")
								.attr("role", "status")
								.children(atMin ? "Whole map" : `Zoom ${Math.round(scaleOf(zoom) * 100)}%`),
							MarkerPopup(h, {
								place: open,
								isAnimated: !settings.disablePopupAnimation,
								onOpen: key => MapMessage.OpenedPlace({ key }),
								onClose: MapMessage.ClosedPlace(),
							}),
							SettingsPanel(h, {
								open: model.settingsOpen,
								tab: isBeside ? null : model.settingsTab,
								onTab: tab => MapMessage.SelectedSettingsTab({ tab }),
								draft: model.draft,
								onOpen: MapMessage.OpenedSettings(),
								onChange: draft => MapMessage.ChangedDraft({ draft }),
								onCancel: MapMessage.CanceledSettings(),
								onSave: MapMessage.SavedDraft(),
							}),
						),
					)
			},
		})
		.pipe(Component.provide(ToggleFilter.layer))
}
