import type { MapConfigLayer } from "@/data/interactive-map"
import type { Location, MapMarker } from "@/map-configs/markers"
import { Array as Arr, Option, Schema } from "effect"
import { Head, Mount, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { NavigationLinks, Popover, PopoverTrigger, Toolbar } from "effect/ui/kit"
import layerSizes from "virtual:map-layer-sizes"
import { markerIconSize } from "@/map-state/markers"
import { layerHref } from "../routes"
import { DriveMap } from "./drive-map"
import { MapId, allLayers, layerOf, maps, type LayerRef } from "./maps"
import {
	MAX_ZOOM,
	MIN_ZOOM,
	MapView,
	PAN_STEP_PX,
	centered,
	clampView,
	dragBy,
	scaleOf,
	viewStyle,
	zoomToNextWholeLevel,
	type ImageSize,
} from "./view"

const ICON_SIZE = 32

const POPUP_ID = "map-marker-popup"

const HELP_ID = "map-keyboard-help"

const CENTER = { dx: 0, dy: 0 }

interface Place {
	readonly key: string
	readonly marker: MapMarker
	readonly location: Location
	readonly title: string
	/** The title, numbered when it repeats in the layer, so each button's name is its own. */
	readonly name: string
	readonly description: string
}

const placesOf = (layer: MapConfigLayer): ReadonlyArray<Place> => {
	const places = Arr.flatMap(layer.markers, marker =>
		Arr.map(marker.locations, (location, index) => ({
			key: `${layer.id}-${marker.id}-${index}`,
			marker,
			location,
			title: location.title || marker.title,
			description: location.description || marker.description,
		})),
	)

	const totals = Arr.groupBy(places, place => place.title)
	const seen = new Map<string, number>()

	return Arr.map(places, place => {
		const total = totals[place.title]?.length ?? 1
		const nth = (seen.get(place.title) ?? 0) + 1

		seen.set(place.title, nth)

		return { ...place, name: total === 1 ? place.title : `${place.title} (${nth} of ${total})` }
	})
}

const tilesOf = (layer: MapConfigLayer) => layerSizes[layer.image]?.tiles ?? null

const pageTitle = (ref: LayerRef): string => {
	const map = maps[ref.mapId]
	const layer = layerOf(ref)

	return map.config.layers[0] === layer
		? `${map.title} Interactive Map`
		: `${map.title} Interactive Map (${layer.title})`
}

const sizeOf = (layer: MapConfigLayer): ImageSize => {
	const size = layerSizes[layer.image]

	if (size === undefined) throw new Error(`No size was generated for ${layer.image}`)

	return size
}

const MapMessage = UiSchema.TaggedEnum({
	SettledView: { view: MapView },
	ClickedZoom: { direction: Schema.Literals([1, -1]) },
	ClickedPan: { dx: Schema.Finite, dy: Schema.Finite },
	ClickedReset: {},
	RequestedOpenPlace: { key: Schema.NullOr(Schema.String) },
	RequestedClosePlace: {},
})

export const MapPage = Html.component({
	name: "MapPage",
	props: Schema.Struct({ mapId: MapId, layerId: Schema.String }),
	model: Schema.Struct({ view: MapView, openPlace: Schema.NullOr(Schema.String) }),
	message: MapMessage,
}).make({
	init: $ => ({ view: centered(sizeOf(layerOf($.props))), openPlace: null }),
	update: {
		SettledView: ($, { view }) => $.evolve({ view }),
		ClickedZoom: ($, { direction }) =>
			$.evolve({
				view: zoomToNextWholeLevel($.model.view, direction, CENTER, sizeOf(layerOf($.props))),
			}),
		ClickedPan: ($, offset) =>
			$.evolve({ view: dragBy($.model.view, offset, sizeOf(layerOf($.props))) }),
		ClickedReset: $ => $.evolve({ view: centered(sizeOf(layerOf($.props))) }),
		RequestedOpenPlace: ($, { key }) => {
			const layer = layerOf($.props)
			const size = sizeOf(layer)

			return Option.match(
				Arr.findFirst(placesOf(layer), p => p.key === key),
				{
					onNone: () => $.model,
					onSome: ({ key, location }) =>
						$.evolve({
							openPlace: key,
							view: clampView(
								{
									centerX: location.x * size.width,
									centerY: location.y * size.height,
									zoom: $.model.view.zoom,
								},
								size,
							),
						}),
				},
			)
		},
		RequestedClosePlace: $ => $.evolve({ openPlace: null }),
	},
	head: $ => [Head.title(pageTitle($.props))],
	view: (h, model) => {
		const layer = layerOf(h.props)
		const size = sizeOf(layer)
		const places = placesOf(layer)
		const open = Option.getOrUndefined(Arr.findFirst(places, p => p.key === model.openPlace))

		const marker = ({ key, marker, location, name }: Place) => {
			const position = `left:${location.x * 100}%;top:${location.y * 100}%`

			if (marker.type === "label") {
				return h.span
					.class(
						"map-marker map-label rounded bg-black/60 px-2 py-1 text-sm whitespace-nowrap text-white shadow-lg",
					)
					.attr("style", position)
					.children(marker.title)
			}

			const px = markerIconSize(marker, ICON_SIZE)
			const src = Option.getOrElse(marker.icon, () => `/icons/${marker.category}/${marker.id}.webp`)

			return PopoverTrigger(h, {
				element: h.button
					.attr("id", key)
					.attr("aria-label", name)
					.class("map-marker cursor-pointer")
					.attr("style", position),
				props: { open: model.openPlace === key, popupId: POPUP_ID },
			}).children(
				h.img.attrs({
					src,
					alt: "",
					width: String(px),
					height: String(px),
					loading: "lazy",
					draggable: "false",
				}),
			)
		}

		const layerSwitcher = () => {
			const refs = allLayers(h.props.mapId)

			if (refs.length < 2) return null

			return NavigationLinks(h, {
				view: links =>
					links
						.root(h.nav.class("absolute top-8 left-4 z-10").attr("aria-label", "Map layers"))
						.children(
							links.list(h.ul.class("flex gap-1 rounded-md bg-background p-1 shadow-lg")).children(
								...Arr.map(refs, ref =>
									links.item(h.li.key(ref.layerId)).children(
										links
											.link({
												element: h.a
													.class("map-layer-link rounded px-3 py-1 text-sm")
													.attr("href", layerHref(ref)),
												active: ref.layerId === h.props.layerId,
											})
											.children(layerOf(ref).title),
									),
								),
							),
						),
			})
		}

		const controls = [
			{
				value: "zoom-in",
				label: "Zoom in",
				icon: "+",
				message: MapMessage.ClickedZoom({ direction: 1 }),
				disabled: model.view.zoom >= MAX_ZOOM,
			},
			{
				value: "zoom-out",
				label: "Zoom out",
				icon: "−",
				message: MapMessage.ClickedZoom({ direction: -1 }),
				disabled: model.view.zoom <= MIN_ZOOM,
			},
			{ value: "reset", label: "Reset zoom", icon: "⟲", message: MapMessage.ClickedReset() },
			{
				value: "pan-up",
				label: "Pan up",
				icon: "↑",
				message: MapMessage.ClickedPan({ dx: 0, dy: PAN_STEP_PX }),
			},
			{
				value: "pan-left",
				label: "Pan left",
				icon: "←",
				message: MapMessage.ClickedPan({ dx: PAN_STEP_PX, dy: 0 }),
			},
			{
				value: "pan-right",
				label: "Pan right",
				icon: "→",
				message: MapMessage.ClickedPan({ dx: -PAN_STEP_PX, dy: 0 }),
			},
			{
				value: "pan-down",
				label: "Pan down",
				icon: "↓",
				message: MapMessage.ClickedPan({ dx: 0, dy: -PAN_STEP_PX }),
			},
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
							.class("map-controls absolute top-8 right-4 z-10")
							.attr("aria-label", "Map controls"),
					)
					.children(
						...Arr.map(controls, ({ value, label, icon, message }) =>
							tools
								.button({
									element: h.button
										.class("map-control")
										.attr("aria-label", label)
										.on("click", message),
									value,
								})
								.children(icon),
						),
					),
		})

		return h.main.class("relative h-dvh w-full overflow-clip bg-accent").children(
			h.h1.class("sr-only").children(pageTitle(h.props)),
			layerSwitcher(),
			toolbar,
			h.p
				.class("sr-only")
				.attr("id", HELP_ID)
				.children(
					"Drag to pan, scroll or pinch to zoom. With the map focused, the arrow keys pan, plus and minus zoom, and 0 resets. Tab moves through the markers.",
				),
			h.div
				.class("map-viewport absolute inset-0")
				.attr("tabindex", "0")
				.attr("role", "region")
				.attr("aria-roledescription", "map")
				.attr("aria-label", pageTitle(h.props))
				.attr("aria-describedby", HELP_ID)
				.attr("style", viewStyle(model.view, size))
				.onMount(
					DriveMap({
						view: model.view,
						width: size.width,
						height: size.height,
						image: layer.image,
						tiles: tilesOf(layer),
					}).pipe(Mount.map(view => MapMessage.SettledView({ view }))),
				)
				.children(
					h.div.class("map-stage").children(
						h.img.attrs({
							src: layer.image,
							alt: "",
							width: String(size.width),
							height: String(size.height),
							draggable: "false",
							fetchpriority: "high",
						}),
						h.div.class("map-tiles"),
					),
					h.div.class("map-markers").children(...Arr.map(places, marker)),
				),
			h.p
				.class("sr-only")
				.attr("role", "status")
				.children(`Zoom ${Math.round(scaleOf(model.view.zoom) * 100)}%`),
			Popover(h, {
				props: {
					open: open !== undefined,
					id: POPUP_ID,
					triggerId: model.openPlace,
					side: "top",
					sideOffset: 12,
					collisionPadding: 16,
					keepMounted: true,
				},
				onEmit: {
					RequestedOpen: ({ triggerId }) => MapMessage.RequestedOpenPlace({ key: triggerId }),
					RequestedClose: () => MapMessage.RequestedClosePlace(),
					Settled: () => undefined,
				},
				view: popover =>
					h.div.class("contents").children(
						popover.portal(h.div)?.children(
							popover.positioner(h.div).children(
								popover
									.popup(h.div)
									.class(
										"relative w-80 rounded-md bg-background p-4 text-center shadow-lg ring-2 ring-border",
									)
									.children(
										popover.arrow(h.div).class("map-popup-arrow"),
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
												"absolute top-1 right-1 grid size-9 place-items-center rounded text-xl text-muted-foreground",
											)
											.attr("aria-label", "Close")
											.children("×"),
									),
							),
						),
					),
			}),
		)
	},
})
