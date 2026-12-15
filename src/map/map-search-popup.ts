import type { MapConfig } from "@/data/interactive-map"
import { cn } from "cn"
import { Array as Arr, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Autocomplete, Popover } from "effect/ui/kit"
import { Search } from "lucide"
import { Icon } from "@/components/icon"
import { isShown } from "@/map/filters"
import { mapConfigs } from "@/map/map-config-query"
import { PressMethod } from "@/map/map-search"
import { shownLayer } from "@/map/markers"
import { placesOf } from "@/map/places"
import { searchEntriesOf, searchFor, type SearchEntry } from "@/map/search"
import { MapRoute } from "@/map/toggle-filter"
import { capitalize } from "@/utils/shared-functions"

export const MapSearchPopupEvents = UiSchema.TaggedEnum({
	RequestedClose: {},
	/** A result was picked, so the popup closes at once. */
	Chose: {},
	/** The popup has closed after a pick, so the page can show the result. */
	Picked: { key: Schema.String },
})

const Message = UiSchema.TaggedEnum({
	RequestedClose: {},
	UpdatedQuery: { query: Schema.String },
	PickedResult: { label: Schema.String },
	Settled: { open: Schema.Boolean },
})

/** The areas and markers the search looks through: those the filters show. */
const entriesOf = (config: MapConfig, route: MapRoute): ReadonlyArray<SearchEntry> => {
	const places = placesOf(shownLayer(config, route))

	const shown = new Set(
		Arr.flatMap(places, ({ key, filterId }) => (isShown(route.search, filterId) ? [key] : [])),
	)

	// The areas group the markers, so they're left out only after that, when their names are hidden.
	return Arr.filter(
		searchEntriesOf(places, place => capitalize(place.filterId)),
		({ value }) => shown.has(value),
	)
}

/** The map search's popup, which `MapSearch` loads with its first open. */
export const MapSearchPopup = Html.component({
	name: "MapSearchPopup",
	props: Schema.Struct({
		route: MapRoute,
		config: mapConfigs.schema,
		open: Schema.Boolean,
		/** The popup's own, which the button names. */
		id: Schema.String,
		/** The button's, which the popup is placed against and gives focus back to. */
		triggerId: Schema.String,
		/** A key and a pick open and close it at once. A press scales it out of the button. */
		instant: Schema.Boolean,
		openMethod: Schema.NullOr(PressMethod),
	}),
	model: Schema.Struct({
		query: Schema.String,
		/** The result picked while this closes. A marker's popup can only take focus after. */
		picked: Schema.NullOr(Schema.String),
	}),
	message: Message,
	events: MapSearchPopupEvents,
	restore: false,
}).make({
	init: () => ({ query: "", picked: null }),
	update: {
		RequestedClose: $ => $.emit(MapSearchPopupEvents.RequestedClose()),
		UpdatedQuery: ($, { query }) => $.evolve({ query }),
		// Labels are unique on a layer.
		PickedResult: ($, { label }) =>
			Option.match(
				Arr.findFirst(entriesOf($.props.config, $.props.route), entry => entry.label === label),
				{
					onNone: () => $.model,
					onSome: ({ value }) => $.evolve({ picked: value }).emit(MapSearchPopupEvents.Chose()),
				},
			),
		// Each open starts with an empty search.
		Settled: ($, { open }) => {
			if (open) return $.model
			const { picked } = $.model
			const reset = $.evolve({ query: "", picked: null })

			return picked === null ? reset : reset.emit(MapSearchPopupEvents.Picked({ key: picked }))
		},
	},
	view: (h, { query }) => {
		const { open, id, triggerId, instant, openMethod } = h.props

		return Popover(h, {
			key: "search",
			props: {
				open,
				id,
				triggerId,
				openMethod,
				side: "bottom",
				align: "start",
				sideOffset: 6,
				positionMethod: "fixed",
				// Clear of the site's header, and in line with the buttons on a phone.
				collisionPadding: { top: 72, right: 16, bottom: 8, left: 16 },
			},
			onEmit: {
				RequestedOpen: () => undefined,
				RequestedClose: () => Message.RequestedClose(),
				Settled: ({ open }) => Message.Settled({ open }),
			},
			view: popover => {
				/** The box and its list, which holds every area and its markers until something is typed. */
				const panel = () => {
					const entries = entriesOf(h.props.config, h.props.route)
					const kinds = new Map(Arr.map(entries, entry => [entry.value, entry.kind]))
					const found = searchFor(entries, query)
					const item = ({ value, label }: SearchEntry) => ({ value, label })

					return Autocomplete(h, {
						props: {
							open: true,
							inline: true,
							value: query,
							items: Arr.map(entries, item),
							filteredItems: Arr.map(found, item),
							autoHighlight: true,
						},
						onEmit: {
							RequestedOpen: () => undefined,
							// A pick asks to change the text, then to close. With the whole label typed there is
							// nothing to change, so only the close tells of it.
							RequestedClose: ({ reason }) => {
								if (reason === "item-press") return Message.PickedResult({ label: query })

								// The list takes Escape for itself, so the popover around it doesn't hear it.
								return reason === "escape-key" ? Message.RequestedClose() : undefined
							},
							Updated: ({ value, reason }) =>
								reason === "item-press"
									? Message.PickedResult({ label: value })
									: Message.UpdatedQuery({ query: value }),
							Highlighted: () => undefined,
							Settled: () => undefined,
						},
						view: search =>
							h.div.class("contents").children(
								h.div.class("flex h-10 items-center gap-2 border-b px-3").children(
									Icon(h, Search, "size-4 shrink-0 text-muted-foreground"),
									search.input(
										// Named, as a tap would otherwise focus the box around it.
										popover.initialFocus(
											h.input
												.class(
													"h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm",
												)
												.attrs({
													type: "text",
													placeholder: "Search the map",
													"aria-label": "Search areas and markers",
													autocomplete: "off",
													enterkeyhint: "search",
												}),
										),
									),
								),
								h.div
									.class(
										"max-h-[min(20rem,calc(var(--available-height)-3rem))] overflow-y-auto overscroll-contain",
									)
									.children(
										search
											.empty(h.div.class("p-4 text-center text-sm text-muted-foreground empty:p-0"))
											.children("Nothing on this map matches"),
										search.list(h.div.class("p-1 data-empty:p-0")).children(
											...Arr.map(search.items, ({ value, label }) =>
												search
													.item({
														element: h.div
															.key(value)
															.class(
																cn(
																	"flex min-h-7 cursor-default items-center rounded-md py-1 pr-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground pointer-coarse:min-h-10",
																	kinds.get(value) === "area"
																		? "pl-2 font-medium"
																		: "pl-5 text-foreground/80",
																),
															),
														value,
													})
													.children(label),
											),
										),
									),
								search
									.status(h.div.class("sr-only"))
									.children(`${found.length} ${found.length === 1 ? "result" : "results"}`),
							),
					})
				}

				return h.div
					.class("contents")
					.children(
						popover
							.portal(h.div.class("popup-layer"))
							?.children(
								popover
									.positioner(h.div.class("z-50"))
									.children(
										popover
											.popup(
												h.div.class(
													cn(
														"w-[calc(100vw-2rem)] origin-(--transform-origin) overflow-clip rounded-lg bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none sm:w-80",
														!instant &&
															"duration-150 ease-out data-closed:animate-out data-closed:duration-100 data-closed:fade-out-0 data-closed:zoom-out-95 data-instant:animate-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95",
													),
												),
											)
											.children(
												popover.title(h.h2.class("sr-only")).children("Search the map"),
												panel(),
											),
									),
							),
					)
			},
		})
	},
})
