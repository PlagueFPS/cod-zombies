import type { MapMarker } from "@/map-configs/markers"
import { Array as Arr, Effect, Option, Schema, String as Str } from "effect"
import { Command, Component, Router, UiSchema } from "effect/ui"
import { Html, HtmlCommand, HtmlSubscription } from "effect/ui/html"
import {
	Autocomplete,
	AutocompleteChangeReason,
	Collapsible,
	NavigationLinks,
	Switch,
} from "effect/ui/kit"
import { AppRoute, MapRoute, layerHref } from "../routes"
import { filterIdsOf, hiddenOf, searchOf, toggle } from "./filters"
import { MapId, allLayers, layerOf, maps } from "./maps"
import { CATEGORIES, filtersOf, iconOf, placesOf, type Filter } from "./places"
import { searchEntriesOf, searchFor, type SearchEntry } from "./search"

export const SIDEBAR_ID = "map-sidebar"

const Category = Schema.Literals(CATEGORIES)

const SearchInput = Html.ref("MapSearch.input", "input")

/** What the sidebar asks of the page. */
export const SidebarEvents = UiSchema.TaggedEnum({
	/** A search result was picked: the map shows the area or opens the marker. */
	Picked: { key: Schema.String },
	/** "/" was pressed, so the sidebar has to be open for its search box to take focus. */
	RequestedSearch: {},
})

const SidebarMessage = UiSchema.TaggedEnum({
	UpdatedQuery: { value: Schema.String, reason: AutocompleteChangeReason },
	ToggledResults: { open: Schema.Boolean },
	SettledResults: { open: Schema.Boolean },
	PressedSearchKey: {},
	ToggledFilter: { ids: Schema.Array(Schema.String) },
	ShowedAll: {},
	HidAll: {},
	ToggledCategory: { category: Category, open: Schema.Boolean },
	ClickedCopyLink: {},
	CopiedLink: {},
	FailedCopyLink: {},
})

// `writeText` runs before the body's first wait, inside the click that issued it.
const CopyLink = Command.make("CopyLink", { args: { path: Schema.String } }, ({ path }) =>
	Effect.tryPromise(() =>
		navigator.clipboard.writeText(new URL(path, window.location.origin).href),
	).pipe(
		Effect.match({
			onSuccess: () => SidebarMessage.CopiedLink(),
			onFailure: () => SidebarMessage.FailedCopyLink(),
		}),
	),
)

// One switch covers every perk, so it shows one perk's icon.
const filterIconOf = (marker: MapMarker) =>
	marker.type === "perk" ? "/perks/juggernog-bo6.webp" : iconOf(marker)

const COPY_STATUS = { idle: "", copied: "Link copied", failed: "Couldn't copy the link" } as const

/** The areas and markers the search box looks through: those the filters show. */
const entriesOf = (route: MapRoute, layerId: string): ReadonlyArray<SearchEntry> => {
	const layer = layerOf({ mapId: route.params.mapId, layerId })
	const hidden = hiddenOf(route.search, filterIdsOf(layer.markers))

	const kinds = new Map(
		Arr.flatMap(filtersOf(layer), ({ filters }) => Arr.map(filters, f => [f.id, f.title])),
	)

	return searchEntriesOf(
		Arr.filter(placesOf(layer), place => !hidden.has(place.filterId)),
		place => kinds.get(place.filterId) ?? "",
	)
}

/**
 * The map's sidebar: a search over the map's areas and markers, the maps, the layers, a switch for
 * each kind of marker, and a link to share what it shows. The filters live in the URL, so the
 * sidebar keeps only the search and which groups are folded.
 */
export const MapSidebar = Html.component({
	name: "MapSidebar",
	props: Schema.Struct({ route: MapRoute, layerId: Schema.String, open: Schema.Boolean }),
	model: Schema.Struct({
		query: Schema.String,
		results: Schema.Boolean,
		/** The result picked while its list closes. The map's popup can only take focus after. */
		picked: Schema.NullOr(Schema.String),
		folded: Schema.Array(Category),
		copy: Schema.Literals(["idle", "copied", "failed"]),
	}),
	message: SidebarMessage,
	events: SidebarEvents,
}).make({
	init: () => ({ query: "", results: false, picked: null, folded: [], copy: "idle" }),
	update: ($, message) => {
		const layer = layerOf({ mapId: $.props.route.params.mapId, layerId: $.props.layerId })
		const all = filterIdsOf(layer.markers)
		const hidden = hiddenOf($.props.route.search, all)

		const show = (next: ReadonlySet<string>) =>
			$.run(Router.patchSearch(AppRoute, $.props.route, searchOf(next, all)).pipe(Command.asNoop))

		return SidebarMessage.match(message, {
			// A pick puts the result's label in the box. Labels are unique on a layer.
			UpdatedQuery: ({ value, reason }) => {
				const next = $.evolve({ query: value })

				if (reason !== "item-press") return next

				return Option.match(
					Arr.findFirst(entriesOf($.props.route, $.props.layerId), entry => entry.label === value),
					{
						onNone: () => next,
						onSome: entry => $.evolve({ query: value, picked: entry.value }),
					},
				)
			},
			ToggledResults: ({ open }) => $.evolve({ results: open }),
			SettledResults: ({ open }) =>
				open || $.model.picked === null
					? $.evolve({})
					: $.evolve({ picked: null }).emit(SidebarEvents.Picked({ key: $.model.picked })),
			PressedSearchKey: () =>
				$.emit(SidebarEvents.RequestedSearch()).run(
					HtmlCommand.focus(SearchInput, () => Component.noop),
				),
			ToggledFilter: ({ ids }) => show(toggle(hidden, ids)),
			ShowedAll: () => show(new Set()),
			HidAll: () => show(new Set(all)),
			ToggledCategory: ({ category, open }) =>
				$.evolve({
					folded: folded =>
						open ? Arr.filter(folded, c => c !== category) : [...folded, category],
				}),
			ClickedCopyLink: () =>
				$.evolve({ copy: "idle" }).run(CopyLink.make({ path: AppRoute.print($.props.route) })),
			CopiedLink: () => $.evolve({ copy: "copied" }),
			FailedCopyLink: () => $.evolve({ copy: "failed" }),
		})
	},
	subscriptions: () => [
		HtmlSubscription.keySequences([{ key: "/", message: SidebarMessage.PressedSearchKey() }]),
	],
	view: (h, model) => {
		const { route, layerId } = h.props
		const { mapId } = route.params
		const layer = layerOf({ mapId, layerId })
		const hidden = hiddenOf(route.search, filterIdsOf(layer.markers))
		const layers = allLayers(mapId)
		const entries = entriesOf(route, layerId)
		const kinds = new Map(Arr.map(entries, entry => [entry.value, entry.kind]))
		const shown = searchFor(entries, model.query)
		const item = ({ value, label }: SearchEntry) => ({ value, label })

		// Results list every area, each followed by its markers, so with an empty box the list is
		// the whole map as text.
		const search = Autocomplete(h, {
			key: "search",
			props: {
				open: model.results,
				value: model.query,
				items: Arr.map(entries, item),
				filteredItems: Arr.map(shown, item),
				autoHighlight: true,
				openOnInputClick: true,
			},
			onEmit: {
				RequestedOpen: () => SidebarMessage.ToggledResults({ open: true }),
				RequestedClose: () => SidebarMessage.ToggledResults({ open: false }),
				Updated: ({ value, reason }) => SidebarMessage.UpdatedQuery({ value, reason }),
				Highlighted: () => undefined,
				Settled: ({ open }) => SidebarMessage.SettledResults({ open }),
			},
			view: results =>
				h.div.class("map-search").children(
					results.inputGroup(h.div.class("map-search-group")).children(
						results.input(
							h.input.ref(SearchInput).class("map-search-input").attrs({
								type: "text",
								placeholder: "Search areas and markers",
								"aria-label": "Search areas and markers",
								"aria-keyshortcuts": "/",
								autocomplete: "off",
							}),
						),
						results
							.clear({
								element: h.button.class("map-search-clear").attr("aria-label", "Clear search"),
							})
							?.children("×"),
					),
					results.positioner(h.div.class("map-search-positioner")).children(
						results.popup(h.div.class("map-search-popup")).children(
							results
								.empty(h.div.class("map-search-empty"))
								.children("Nothing on this map matches"),
							results.list(h.div).children(
								...Arr.map(results.items, ({ value, label }) =>
									results
										.item({
											element: h.div.class("map-search-item").attr("data-kind", kinds.get(value)),
											value,
										})
										.children(label),
								),
							),
						),
					),
					results
						.status(h.div.class("sr-only"))
						.children(
							model.results ? `${shown.length} ${shown.length === 1 ? "result" : "results"}` : "",
						),
				),
		})

		const links = <A>(
			label: string,
			items: ReadonlyArray<A>,
			key: (item: A) => string,
			href: (item: A) => string,
			title: (item: A) => string,
			active: (item: A) => boolean,
		) =>
			NavigationLinks(h, {
				key: label,
				view: nav =>
					nav.root(h.nav.attr("aria-label", label)).children(
						nav.list(h.ul.class("flex flex-col gap-0.5")).children(
							...Arr.map(items, item =>
								nav.item(h.li.key(key(item))).children(
									nav
										.link({
											element: h.a
												.class("map-layer-link block rounded px-3 py-1.5 text-sm")
												.attr("href", href(item)),
											active: active(item),
										})
										.children(title(item)),
								),
							),
						),
					),
			})

		const filterSwitch = (filter: Filter) =>
			h.li.key(filter.id).children(
				Switch(h, {
					props: { checked: !hidden.has(filter.id) },
					onToggle: () => SidebarMessage.ToggledFilter({ ids: [filter.id] }),
					view: parts =>
						h.label.class("map-filter").children(
							filter.marker.type === "label"
								? h.span.class("map-filter-icon").attr("aria-hidden", "true").children("📍")
								: h.img.class("map-filter-icon").attrs({
										src: filterIconOf(filter.marker),
										alt: "",
										width: "28",
										height: "28",
										loading: "lazy",
									}),
							h.span.class("flex-1").children(filter.title),
							h.span.class("map-filter-count").children(String(filter.count)),
							parts
								.root(h.button.class("map-switch"))
								.children(parts.thumb(h.span.class("map-switch-thumb"))),
						),
				}),
			)

		const category = ({ category, filters }: ReturnType<typeof filtersOf>[number]) =>
			Collapsible(h, {
				key: category,
				props: { open: !model.folded.includes(category) },
				onEmit: {
					Toggled: ({ open }) => SidebarMessage.ToggledCategory({ category, open }),
					Settled: () => undefined,
				},
				view: parts =>
					parts
						.root(h.section.class("map-filter-group"))
						.children(
							h.h3.children(
								parts
									.trigger(h.button.class("map-filter-group-trigger"))
									.children(
										Str.capitalize(category),
										h.span.attr("aria-hidden", "true").children("▾"),
									),
							),
							parts
								.panel(h.div)
								?.children(
									h.ul.class("flex flex-col gap-1").children(...Arr.map(filters, filterSwitch)),
								),
						),
			})

		return h.aside
			.id(SIDEBAR_ID)
			.class("map-sidebar")
			.attr("aria-label", "Map sidebar")
			.attr("data-open", h.props.open ? "" : undefined)
			.children(
				h.h2.class("text-lg font-extrabold").children(maps[mapId].title),
				search,
				h.h3.class("map-sidebar-heading").children("Maps"),
				links(
					"Maps",
					MapId.literals,
					id => id,
					id => AppRoute.Map.href({ params: { mapId: id } }),
					id => maps[id].title,
					id => id === mapId,
				),
				layers.length > 1 &&
					h.h3.class("map-sidebar-heading").children(`Layers (${layers.length})`),
				layers.length > 1 &&
					links(
						"Layers",
						layers,
						ref => ref.layerId,
						ref => layerHref(ref, route.search),
						ref => layerOf(ref).title,
						ref => ref.layerId === layerId,
					),
				h.h3.class("map-sidebar-heading").children("Markers"),
				h.div
					.class("flex gap-2")
					.children(
						h.button
							.class("map-sidebar-button")
							.on("click", SidebarMessage.ShowedAll())
							.children("Show all"),
						h.button
							.class("map-sidebar-button")
							.on("click", SidebarMessage.HidAll())
							.children("Hide all"),
					),
				...Arr.map(filtersOf(layer), category),
				h.div
					.class("mt-auto flex items-center gap-2 border-t border-border pt-3")
					.children(
						h.button
							.class("map-sidebar-button")
							.on("click", SidebarMessage.ClickedCopyLink())
							.children("Copy link"),
						h.p
							.class("text-sm text-muted-foreground")
							.attr("role", "status")
							.children(COPY_STATUS[model.copy]),
					),
			)
	},
})
