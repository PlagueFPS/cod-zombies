import type { MapConfigLayer } from "@/data/interactive-map"
import { Array as Arr, Option, Order, Schema } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { Component, Head, Mount, UiSchema, View } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { Popover, PopoverTrigger, Toolbar } from "effect/ui/kit"
import layerSizes from "virtual:map-layer-sizes"
import { markerIconSize } from "@/map-state/markers"
import { MapRoute } from "../routes"
import { boundsOf, centerOf, clusterPins } from "./cluster"
import { DriveMap, MapEvent, POPUP_ID, Reveal } from "./drive-map"
import { filterIdsOf, hiddenOf } from "./filters"
import { isFirstLayer, layerOf, maps, type LayerRef } from "./maps"
import { MapSettingsDialog } from "./MapSettingsDialog"
import { MapSidebar, SIDEBAR_ID } from "./MapSidebar"
import { areasAround, iconOf, isLabel, numberRepeats, placesOf, type Place } from "./places"
import { Settings } from "./settings"
import { allTiles, placeholderUrl, tileUrl } from "./tiles"
import { MapView, maxZoomOf, scaleOf, viewStyle, type Box, type ImageSize } from "./view"

const HELP_ID = "map-keyboard-help"

// The sidebar sits beside the map from this width, and over it below.
const WIDE = "(min-width: 48rem)"

// An area with no markers assigned zooms to this share of the image around its name.
const AREA_FALLBACK = 0.05

/** How close to a zoom limit counts as at it. A pinch lands near a limit but rarely on it. */
const ZOOM_SLACK = 1e-3

const pageTitle = (ref: LayerRef): string => {
	const title = `${maps[ref.mapId].title} Interactive Map`

	return isFirstLayer(ref) ? title : `${title} (${layerOf(ref).title})`
}

const sizeOf = (layer: MapConfigLayer) => {
	const size = layerSizes[layer.image]

	if (size === undefined) throw new Error(`No size was generated for ${layer.image}`)

	return size
}

const refOf = (props: { readonly route: MapRoute; readonly layerId: string }): LayerRef => ({
	mapId: props.route.params.mapId,
	layerId: props.layerId,
})

const at = ({ x, y }: { readonly x: number; readonly y: number }) =>
	`--x:${x * 100}%;--y:${y * 100}%`

/**
 * The box an area's name zooms to: around every marker in it, hidden ones included, so the area
 * frames the same way whatever the filters show.
 */
const areaBoxOf = (layer: MapConfigLayer, size: ImageSize, name: Place): Box => {
	const places = placesOf(layer)
	// A town's box takes in its buildings and what's in them.
	const members = Arr.filter(places, place => areasAround(places, place).includes(name.marker.id))

	if (members.length > 0) return boundsOf([name, ...members], size)
	const reach = { x: AREA_FALLBACK * size.width, y: AREA_FALLBACK * size.height }

	return {
		minX: name.x * size.width - reach.x,
		minY: name.y * size.height - reach.y,
		maxX: name.x * size.width + reach.x,
		maxY: name.y * size.height + reach.y,
	}
}

/** Names a cluster by what it holds. */
const clusterName = (group: ReadonlyArray<Place>): string => {
	const titles = Arr.dedupe(Arr.map(group, place => place.title))
	const listed = titles.length > 3 ? [...Arr.take(titles, 3), `${titles.length - 3} more`] : titles

	return `${group.length} markers: ${Arr.join(listed, ", ")}`
}

const MapMessage = UiSchema.TaggedEnum({
	SettledView: { view: MapView, minZoom: Schema.Finite },
	RequestedOpenPlace: { key: Schema.NullOr(Schema.String) },
	RequestedClosePlace: {},
	ClickedSidebarToggle: {},
	ChangedWidth: { wide: Schema.Boolean },
	PickedResult: { key: Schema.String },
	RequestedSearch: {},
})

const MapPageNoDeps = Html.component({
	name: "MapPage",
	props: Schema.Struct({ route: MapRoute, layerId: Schema.String }),
	model: Schema.Struct({
		/** Null for the whole map fitted, which the server draws before the screen is measured. */
		view: Schema.NullOr(MapView),
		/** The zoom that fits the whole map on this screen, null until the map measures it. */
		minZoom: Schema.NullOr(Schema.Finite),
		openPlace: Schema.NullOr(Schema.String),
		/** The last search result picked, for the map to move to. */
		reveal: Schema.NullOr(Reveal),
		/** Whether the reader opened or closed the sidebar, or null to follow the width. */
		sidebar: Schema.NullOr(Schema.Boolean),
		wide: Schema.Boolean,
	}),
	message: MapMessage,
	reads: { settings: Settings },
}).make({
	init: $ => ({
		view: null,
		minZoom: null,
		openPlace: null,
		reveal: null,
		sidebar: null,
		// The server can't know the width. It renders the wide layout, and CSS hides the sidebar
		// on a narrow screen until the first media query match arrives.
		wide: true,
	}),
	update: {
		SettledView: ($, { view, minZoom }) => $.evolve({ view, minZoom }),
		// DriveMap centers the opened marker, from the view on screen.
		RequestedOpenPlace: ($, { key }) => $.evolve({ openPlace: key }),
		RequestedClosePlace: $ => $.evolve({ openPlace: null }),
		ClickedSidebarToggle: $ => $.evolve({ sidebar: !($.model.sidebar ?? $.model.wide) }),
		ChangedWidth: ($, { wide }) => $.evolve({ wide }),
		// An area zooms to its box. A marker opens, centered at no less than its area's zoom. On a
		// narrow screen the sidebar covers the map, so it closes.
		PickedResult: ($, { key }) => {
			const layer = layerOf(refOf($.props))
			const size = sizeOf(layer)
			const places = placesOf(layer)
			const place = Arr.findFirst(places, p => p.key === key)

			if (Option.isNone(place)) return $.evolve({})
			const picked = place.value

			const area = isLabel(picked)
				? picked
				: Option.getOrElse(
						Arr.findFirst(places, p => isLabel(p) && p.marker.id === picked.area),
						() => picked,
					)

			const seq = ($.model.reveal?.seq ?? 0) + 1
			const at = isLabel(picked) ? null : { x: picked.x * size.width, y: picked.y * size.height }

			return $.evolve({
				reveal: { seq, box: areaBoxOf(layer, size, area), at },
				openPlace: isLabel(picked) ? null : key,
				sidebar: $.model.wide ? $.model.sidebar : false,
			})
		},
		RequestedSearch: $ => $.evolve({ sidebar: true }),
	},
	subscriptions: () => [
		HtmlSubscription.onMediaQuery(WIDE, wide => MapMessage.ChangedWidth({ wide })),
	],
	head: $ => [Head.title(pageTitle(refOf($.props)))],
	view: (h, model) => {
		const ref = refOf(h.props)
		const settings = h.reads.settings
		const layer = layerOf(ref)
		const size = sizeOf(layer)
		const hidden = hiddenOf(h.props.route.search, filterIdsOf(layer.markers))
		const places = Arr.filter(placesOf(layer), place => !hidden.has(place.filterId))
		const open = Option.getOrUndefined(Arr.findFirst(places, p => p.key === model.openPlace))
		const sidebarOpen = model.sidebar ?? model.wide
		const maxZoom = maxZoomOf(size.tiles)
		const zoom = model.view?.zoom ?? model.minZoom
		const atMax = zoom !== null && zoom >= maxZoom - ZOOM_SLACK
		const atMin = zoom === null || (model.minZoom !== null && zoom <= model.minZoom + ZOOM_SLACK)
		const buttons = Arr.filter(places, place => !isLabel(place))

		/**
		 * The map image. A blurry stand-in under 1 KB shows first, then the whole first level, which
		 * the server draws, then DriveMap's sharper levels.
		 */
		const stage = (image: string) => {
			const picture = (src: string) => h.img.attrs({ src, alt: "", draggable: "false" })

			if (size.tiles === undefined)
				return [
					picture(image).attrs({ width: String(size.width), height: String(size.height) }),
					h.div.class("map-tiles"),
				]
			const { version } = size.tiles

			return [
				picture(placeholderUrl(image, version))
					.class("map-placeholder")
					.attr("fetchpriority", "high"),
				h.div.class("map-base").children(
					...Arr.map(allTiles(size, 0), ({ col, row, rect }) =>
						picture(tileUrl(image, version, 0, col, row))
							.key(`0/${col}-${row}`)
							.attr("data-tile", `0/${col}-${row}`)
							.attr(
								"style",
								`left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px`,
							),
					),
				),
				h.div.class("map-tiles"),
			]
		}

		// The map is one Tab stop. Markers, area names and clusters answer clicks, and the search
		// reaches them from the keyboard.
		const label = (place: Place) => {
			const box = areaBoxOf(layer, size, place)

			return h.button
				.key(place.key)
				.attr("id", place.key)
				.class(
					"map-marker map-label rounded bg-black/60 px-2 py-1 text-sm whitespace-nowrap text-white shadow-lg",
				)
				.attr("tabindex", "-1")
				.attr("data-map-action", "fit")
				.attr("data-map-box", `${box.minX},${box.minY},${box.maxX},${box.maxY}`)
				.attr("style", at(place))
				.children(place.marker.title)
		}

		const marker = (place: Place) => {
			const px = markerIconSize(place.marker, settings.iconSize)

			return PopoverTrigger(h, {
				element: h.button
					.key(place.key)
					.attr("id", place.key)
					.attr("aria-label", place.name)
					.attr("tabindex", "-1")
					.class("map-marker cursor-pointer")
					.attr("style", at(place)),
				props: { open: model.openPlace === place.key, popupId: POPUP_ID },
			}).children(
				h.img.attrs({
					src: iconOf(place.marker),
					alt: "",
					width: String(px),
					height: String(px),
					loading: "lazy",
					// The map image comes first. Icons share what bandwidth it leaves.
					fetchpriority: "low",
					draggable: "false",
				}),
			)
		}

		// DriveMap zooms to the box around a cluster's markers, then focuses its first one.
		const cluster = (group: ReadonlyArray<Place>, first: Place, name: string) => {
			const box = boundsOf(group, size)

			return h.button
				.key(`cluster-${first.key}`)
				.attr("id", `cluster-${first.key}`)
				.class("map-marker map-cluster")
				.attr("aria-label", name)
				.attr("tabindex", "-1")
				.attr("data-map-action", "fit")
				.attr("data-map-box", `${box.minX},${box.minY},${box.maxX},${box.maxY}`)
				.attr("data-map-focus", first.key)
				.attr("style", `${at(centerOf(group))};--cluster-size:${settings.iconSize}px`)
				.children(String(group.length))
		}

		// Markers group only when their icons would overlap on screen. The open marker stays out
		// of any cluster, so its popup keeps pointing at it.
		const groups =
			settings.groupMarkers && zoom !== null && !atMax
				? [
						...clusterPins(
							Arr.filter(buttons, place => place.key !== model.openPlace),
							size,
							scaleOf(zoom),
							settings.iconSize,
						),
						...Arr.map(
							Arr.filter(buttons, place => place.key === model.openPlace),
							place => Arr.of(place),
						),
					]
				: Arr.map(buttons, place => Arr.of(place))

		// Pins keep the order of their first marker. Opening a marker then never moves its button,
		// which would take the focus off it.
		const order = new Map(Arr.map(buttons, (place, index) => [place.key, index]))

		const pinOrder = Order.mapInput(Order.Number, (group: ReadonlyArray<Place>) =>
			Math.min(...Arr.map(group, place => order.get(place.key) ?? 0)),
		)

		const clusters = Arr.filter(groups, group => group.length > 1)
		const clusterNames = numberRepeats(Arr.map(clusters, clusterName))

		const pins = Arr.map(Arr.sort(groups, pinOrder), group =>
			group.length === 1
				? marker(group[0])
				: cluster(group, group[0], clusterNames[clusters.indexOf(group)] ?? ""),
		)

		const controls = [
			{ value: "zoom-in", label: "Zoom in", icon: "+", disabled: atMax },
			{ value: "zoom-out", label: "Zoom out", icon: "−", disabled: atMin },
			{ value: "reset", label: "Reset view", icon: "⟲" },
			...(settings.panButtons
				? [
						{ value: "pan-up", label: "Pan up", icon: "↑" },
						{ value: "pan-left", label: "Pan left", icon: "←" },
						{ value: "pan-right", label: "Pan right", icon: "→" },
						{ value: "pan-down", label: "Pan down", icon: "↓" },
					]
				: []),
		]

		const toolbar = Toolbar(h, {
			props: {
				orientation: "vertical",
				items: Arr.map(controls, ({ value, disabled }) => ({ value, disabled })),
			},
			view: tools =>
				tools
					.root(
						h.div
							.class("map-controls absolute top-8 right-4 bottom-8 z-10")
							.attr("aria-label", "Map controls")
							.attr("data-pan-buttons", settings.panButtons ? "" : undefined),
					)
					.children(
						...Arr.map(controls, ({ value, label, icon }) =>
							tools
								.button({
									element: h.button
										.class("map-control")
										.attr("aria-label", label)
										.attr("data-map-action", value)
										.attr("style", `grid-area:${value}`),
									value,
								})
								.children(icon),
						),
					),
		})

		const popup = Popover(h, {
			props: {
				open: open !== undefined,
				id: POPUP_ID,
				triggerId: model.openPlace,
				side: "top",
				sideOffset: 12,
				collisionPadding: 16,
			},
			onEmit: {
				RequestedOpen: ({ triggerId }) => MapMessage.RequestedOpenPlace({ key: triggerId }),
				RequestedClose: () => MapMessage.RequestedClosePlace(),
				Settled: () => undefined,
			},
			view: popover =>
				popover.portal(h.div)?.children(
					popover.positioner(h.div).children(
						popover
							.popup(h.div)
							.class(
								"map-popup relative w-80 max-w-[calc(100vw-2rem)] rounded-md bg-background p-4 text-center shadow-lg ring-2 ring-border",
							)
							.attr("data-category", settings.popupColors ? open?.marker.category : undefined)
							.attr("data-animate", settings.animatePopups ? "" : undefined)
							.children(
								popover.arrow(h.div).class("map-popup-arrow"),
								h.p
									.class("text-xs font-bold tracking-wide uppercase")
									.children(open?.marker.category ?? ""),
								popover
									.title(h.h2)
									.class("px-6 text-lg font-extrabold")
									.children(open?.title ?? ""),
								popover
									.description(h.p)
									.class("px-2 text-sm text-foreground/90")
									.children(open?.description ?? ""),
								popover
									.close(h.button)
									.class(
										"map-popup-close absolute top-1 right-1 grid size-9 place-items-center rounded text-xl text-muted-foreground",
									)
									.attr("aria-label", "Close")
									.children("×"),
							),
					),
				) ?? View.text(""),
		})

		return h.div
			.class("map-page")
			.attr("data-sidebar", model.sidebar === null ? "auto" : sidebarOpen ? "open" : "closed")
			.children(
				h.div.class("map-page-actions").children(
					h.button
						.class("map-control")
						.attr("aria-label", "Sidebar")
						.attr("aria-controls", SIDEBAR_ID)
						.attr("aria-expanded", sidebarOpen ? "true" : "false")
						.on("click", MapMessage.ClickedSidebarToggle())
						.children("☰"),
					MapSettingsDialog(h, { key: "settings" }),
				),
				MapSidebar(h, {
					key: "sidebar",
					props: { ...h.props, open: sidebarOpen },
					onEmit: {
						Picked: ({ key }) => MapMessage.PickedResult({ key }),
						RequestedSearch: () => MapMessage.RequestedSearch(),
					},
				}),
				h.main.class("relative h-dvh min-w-0 flex-1 overflow-clip bg-accent").children(
					h.h1.class("sr-only").children(pageTitle(ref)),
					toolbar,
					h.p
						.class("sr-only")
						.attr("id", HELP_ID)
						.children(
							"Drag to pan, scroll or pinch to zoom. With the map focused, the arrow keys pan, plus and minus zoom, and 0 resets. To reach a marker or an area from the keyboard, press slash to search.",
						),
					h.div
						.class("map-viewport absolute inset-0")
						.attr("tabindex", "0")
						.attr("role", "region")
						.attr("aria-roledescription", "map")
						.attr("aria-label", pageTitle(ref))
						.attr("aria-describedby", HELP_ID)
						.attr(
							"style",
							`${viewStyle(model.view, size, maxZoom)};--marker-opacity:${settings.opacity}`,
						)
						.onMount(
							DriveMap({
								view: model.view,
								width: size.width,
								height: size.height,
								image: layer.image,
								tiles: size.tiles ?? null,
								openPlace: model.openPlace,
								reveal: model.reveal,
								animateZoom: settings.animateZoom,
								animateFlyTo: settings.animateFlyTo,
							}).pipe(
								Mount.map(
									MapEvent.$match({
										Settled: ({ view, minZoom }) => MapMessage.SettledView({ view, minZoom }),
										LeftPopup: () => MapMessage.RequestedClosePlace(),
									}),
								),
							),
						)
						.children(
							h.div.class("map-stage").children(...stage(layer.image)),
							h.div
								.class("map-markers")
								.children(...Arr.map(Arr.filter(places, isLabel), label), ...pins),
						),
					h.p
						.class("sr-only")
						.attr("role", "status")
						.children(atMin ? "Whole map" : `Zoom ${Math.round(scaleOf(zoom ?? 0) * 100)}%`),
					popup,
				),
			)
	},
})

// Each page has its own registry. The server renders the default settings, and the browser
// reads the saved ones.
export const MapPage = MapPageNoDeps.pipe(Component.provide(AtomRegistry.layer))
