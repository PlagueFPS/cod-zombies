import type { MapConfigLayer } from "@/data/interactive-map"
import type { Location, MapMarker } from "@/map-configs/markers"
import { Option, Schema } from "effect"
import { Head, Mount, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Popover, PopoverTrigger } from "effect/ui/kit"
import layerSizes from "virtual:map-layer-sizes"
import { markerIconSize } from "@/map-state/markers"
import { layerHref } from "../routes"
import { DriveMap } from "./drive-map"
import { MapId, allLayers, layerOf, maps, type LayerRef } from "./maps"
import { Sharpen } from "./sharpen"
import {
	MapView,
	centered,
	clampView,
	viewStyle,
	zoomToNextWholeLevel,
	type ImageSize,
} from "./view"

const ICON_SIZE = 32

const POPUP_ID = "map-marker-popup"

const CENTER = { dx: 0, dy: 0 }

interface Place {
	readonly key: string
	readonly marker: MapMarker
	readonly location: Location
}

const placesOf = (layer: MapConfigLayer): ReadonlyArray<Place> =>
	layer.markers.flatMap(marker =>
		marker.locations.map((location, index) => ({
			key: `${layer.id}-${marker.id}-${index}`,
			marker,
			location,
		})),
	)

const sharperOf = (layer: MapConfigLayer) => layerSizes[layer.image]?.sharper ?? null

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
	ClickedZoomIn: {},
	ClickedZoomOut: {},
	ClickedReset: {},
	RequestedOpenPlace: { key: Schema.NullOr(Schema.String) },
	RequestedClosePlace: {},
})

export const MapPage = Html.component({
	name: "MapPage",
	props: Schema.Struct({ mapId: MapId, layerId: Schema.String, sharpen: Sharpen }),
	model: Schema.Struct({ view: MapView, openPlace: Schema.NullOr(Schema.String) }),
	message: MapMessage,
}).make({
	init: $ => ({ view: centered(sizeOf(layerOf($.props))), openPlace: null }),
	update: {
		SettledView: ($, { view }) => $.evolve({ view }),
		ClickedZoomIn: $ =>
			$.evolve({
				view: zoomToNextWholeLevel($.model.view, 1, CENTER, sizeOf(layerOf($.props))),
			}),
		ClickedZoomOut: $ =>
			$.evolve({
				view: zoomToNextWholeLevel($.model.view, -1, CENTER, sizeOf(layerOf($.props))),
			}),
		ClickedReset: $ => $.evolve({ view: centered(sizeOf(layerOf($.props))) }),
		RequestedOpenPlace: ($, { key }) => {
			const layer = layerOf($.props)
			const place = placesOf(layer).find(p => p.key === key)

			if (place === undefined) return $.model
			const size = sizeOf(layer)

			const view = clampView(
				{
					centerX: place.location.x * size.width,
					centerY: place.location.y * size.height,
					zoom: $.model.view.zoom,
				},
				size,
			)

			return $.evolve({ openPlace: place.key, view })
		},
		RequestedClosePlace: $ => $.evolve({ openPlace: null }),
	},
	head: $ => [Head.title(pageTitle($.props))],
	view: (h, model) => {
		const layer = layerOf(h.props)
		const size = sizeOf(layer)
		const places = placesOf(layer)
		const open = places.find(p => p.key === model.openPlace)

		const marker = ({ key, marker, location }: Place) => {
			const position = `left:${location.x * 100}%;top:${location.y * 100}%`

			if (marker.type === "label") {
				return h.span
					.class(
						"map-marker map-label rounded bg-black/25 px-2 py-1 text-sm whitespace-nowrap text-white shadow-lg",
					)
					.attr("style", position)
					.children(marker.title)
			}

			const px = markerIconSize(marker, ICON_SIZE)
			const src = Option.getOrElse(marker.icon, () => `/icons/${marker.category}/${marker.id}.webp`)

			return PopoverTrigger(h, {
				element: h.button
					.attr("id", key)
					.attr("aria-label", location.title || marker.title)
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

			return h.nav
				.class("absolute top-8 left-4 z-10 flex gap-1 rounded-md bg-background p-1 shadow-lg")
				.attr("aria-label", "Map layers")
				.children(
					...refs.map(ref => {
						const current = ref.layerId === h.props.layerId

						return h.a
							.class(
								current
									? "rounded px-3 py-1 text-sm font-bold bg-accent"
									: "rounded px-3 py-1 text-sm text-muted-foreground",
							)
							.attr("href", layerHref(ref, h.props.sharpen))
							.attr("aria-current", current ? "page" : undefined)
							.children(layerOf(ref).title)
					}),
				)
		}

		return h.main.class("relative h-dvh w-full overflow-hidden bg-accent").children(
			h.div
				.class("map-viewport absolute inset-0")
				.attr("tabindex", "0")
				.attr("role", "application")
				.attr("aria-label", `${pageTitle(h.props)}. Drag to pan, scroll or pinch to zoom.`)
				.attr("style", viewStyle(model.view, size))
				.onMount(
					DriveMap({
						view: model.view,
						width: size.width,
						height: size.height,
						image: layer.image,
						sharper: sharperOf(layer),
						sharpen: h.props.sharpen,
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
					h.div.class("map-markers").children(...places.map(marker)),
				),
			layerSwitcher(),
			h.div
				.class("absolute top-8 right-4 z-10 flex flex-col gap-1")
				.children(
					h.button
						.class("map-control")
						.attr("aria-label", "Zoom In")
						.on("click", MapMessage.ClickedZoomIn())
						.children("+"),
					h.button
						.class("map-control")
						.attr("aria-label", "Zoom Out")
						.on("click", MapMessage.ClickedZoomOut())
						.children("−"),
					h.button
						.class("map-control")
						.attr("aria-label", "Reset Zoom")
						.on("click", MapMessage.ClickedReset())
						.children("⟲"),
				),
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
											.title(h.h3)
											.class("text-lg font-extrabold")
											.children(open === undefined ? "" : open.location.title || open.marker.title),
										popover
											.description(h.p)
											.class("px-2 text-sm text-foreground/90")
											.children(
												open === undefined
													? ""
													: open.location.description || open.marker.description,
											),
										popover
											.close(h.button)
											.class("absolute top-2 right-3 text-muted-foreground")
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
