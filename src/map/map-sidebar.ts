import type { MapConfig } from "@/data/interactive-map"
import type { MarkerCategory } from "@/map-configs/markers"
import { cn } from "cn"
import { Array as Arr, Option, Schema } from "effect"
import { Command, Component, Router, UiSchema } from "effect/ui"
import { Html, HtmlCommand, HtmlSubscription } from "effect/ui/html"
import { Autocomplete, Collapsible } from "effect/ui/kit"
import { ChevronDown, Link2, MapPin, PanelLeft, Search, X } from "lucide"
import { CopyStatus, CopyStatusIcon, copyStatusClass, CopyText } from "@/components/copy-feedback"
import { StatusTag } from "@/components/custom-badges"
import { Icon } from "@/components/icon"
import { IconImage } from "@/components/icon-image"
import { Shortcut, shortcutLabel } from "@/components/shortcut"
import { Socials } from "@/components/socials"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { InputGroup } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { menuPopupClass } from "@/components/ui/menu"
import { Select } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tooltip } from "@/components/ui/tooltip"
import { getInteractiveMaps } from "@/data/interactive-map"
import { classTable } from "@/lib/class-table"
import { hideAll, isShown, shareable, showAll, type MapFilters } from "@/map/filters"
import { findLayer, uniqueMarkerIds } from "@/map/markers"
import { CATEGORIES, filtersOf, iconOf, placesOf, type Filter } from "@/map/places"
import { searchEntriesOf, searchFor, type SearchEntry } from "@/map/search"
import { MapRoute, ToggleFilter } from "@/map/toggle-filter"
import { AppRoute } from "@/routes"
import { isComingSoon } from "@/utils/content-state"
import { capitalize } from "@/utils/shared-functions"

export const SIDEBAR_ID = "map-sidebar"

const SearchInput = Html.ref("MapSidebar.search", "input")

/** What the sidebar asks of the page. */
export const SidebarEvents = UiSchema.TaggedEnum({
	/** A search result was picked: the map shows the area or opens the marker. */
	Picked: { key: Schema.String },
	/** The search key was pressed, so the sidebar has to be open for its search box to take focus. */
	RequestedSearch: {},
	RequestedClose: {},
})

const Category = Schema.Literals(CATEGORIES)

const SidebarMessage = UiSchema.TaggedEnum({
	PickedMap: { mapId: Schema.String },
	PickedLayer: { layerId: Schema.String },
	UpdatedQuery: { value: Schema.String },
	ToggledResults: { open: Schema.Boolean },
	PickedResult: {},
	SettledResults: { open: Schema.Boolean },
	PressedSearchKey: {},
	PressedClose: {},
	ToggledFilter: { id: Schema.String },
	ShowedAll: {},
	HidAll: {},
	ToggledCategory: { category: Category, open: Schema.Boolean },
	PressedCopyLink: {},
	ChangedCopyStatus: { status: CopyStatus },
})

const copyAnnouncement = {
	idle: "",
	copied: "URL copied",
	failed: "Couldn't copy the URL",
} satisfies Record<CopyStatus, string>

const COPY_SHORTCUT = "Mod+Shift+C"

const countTone = classTable({
	general: "text-marker-general-foreground",
	equipment: "text-marker-equipment-foreground",
	upgrades: "text-marker-upgrades-foreground",
	objectives: "text-marker-objectives-foreground",
	transportation: "text-marker-transportation-foreground",
	intel: "text-marker-intel-foreground",
} satisfies Record<MarkerCategory, string>)

export const makeMapSidebar = (mapId: string, { layers }: MapConfig) => {
	const maps = Arr.filter(getInteractiveMaps(), map => !isComingSoon(map.state))

	const layerOf = (route: MapRoute) =>
		Option.getOrElse(findLayer(layers, route.search.layer), () => layers[0])

	/** The areas and markers the search looks through: those the filters show. */
	const entriesOf = (route: MapRoute): ReadonlyArray<SearchEntry> => {
		const places = placesOf(layerOf(route))

		const shown = new Set(
			Arr.flatMap(places, ({ key, filterId }) => (isShown(route.search, filterId) ? [key] : [])),
		)

		// The areas group the markers, so they're left out only after that, when their names are hidden.
		return Arr.filter(
			searchEntriesOf(places, place => capitalize(place.filterId)),
			({ value }) => shown.has(value),
		)
	}

	return Html.component({
		name: "MapSidebar",
		props: Schema.Struct({ route: MapRoute }),
		model: Schema.Struct({
			query: Schema.String,
			results: Schema.Boolean,
			/** The result picked while its list closes. The map's popup can only take focus after. */
			picked: Schema.NullOr(Schema.String),
			folded: Schema.Array(Category),
			copy: CopyStatus,
		}),
		message: SidebarMessage,
		events: SidebarEvents,
		restore: false,
	}).make({
		init: () => ({ query: "", results: false, picked: null, folded: [], copy: "idle" }),
		update: ($, message) => {
			const { route } = $.props
			const ids = uniqueMarkerIds(layerOf(route).markers)

			const search = (patch: Partial<MapRoute["search"]>) =>
				$.run(Router.patchSearch(AppRoute, route, patch).pipe(Command.asNoop))

			const filter = ({ include, exclude }: MapFilters) => search({ include, exclude })

			return SidebarMessage.match(message, {
				PickedMap: picked =>
					picked.mapId === mapId
						? $.model
						: $.run(
								Router.push(
									AppRoute,
									AppRoute.Map({
										params: { mapId: picked.mapId },
										search: { include: [], exclude: [] },
									}),
								).pipe(Command.asNoop),
							),
				PickedLayer: ({ layerId }) =>
					search({ layer: layerId === layers[0]?.id ? undefined : layerId }),
				UpdatedQuery: ({ value }) => $.evolve({ query: value }),
				ToggledResults: ({ open }) => $.evolve({ results: open }),
				// A pick puts the result's label in the box, then closes the list. Labels are unique on a
				// layer.
				PickedResult: () =>
					$.evolve({
						results: false,
						picked: Arr.findFirst(entriesOf(route), ({ label }) => label === $.model.query).pipe(
							Option.map(({ value }) => value),
							Option.getOrNull,
						),
					}),
				SettledResults: ({ open }) =>
					open || $.model.picked === null
						? $.model
						: $.evolve({ picked: null }).emit(SidebarEvents.Picked({ key: $.model.picked })),
				PressedSearchKey: () =>
					$.emit(SidebarEvents.RequestedSearch()).run(
						HtmlCommand.focus(SearchInput, () => Component.noop),
					),
				PressedClose: () => $.emit(SidebarEvents.RequestedClose()),
				ToggledFilter: ({ id }) =>
					$.run(ToggleFilter.make({ route, ids, id }).pipe(Command.asNoop)),
				ShowedAll: () => filter(showAll),
				HidAll: () => filter(hideAll(ids)),
				ToggledCategory: ({ category, open }) =>
					$.evolve({
						folded: folded =>
							open ? Arr.filter(folded, other => other !== category) : [...folded, category],
					}),
				PressedCopyLink: () => {
					const { layer } = route.search

					const path = AppRoute.print(
						AppRoute.Map({
							params: route.params,
							search: { ...shareable(route.search, ids), layer },
						}),
					)

					return $.run(
						CopyText.make({ text: new URL(path, window.location.origin).href }).pipe(
							Command.map(status => SidebarMessage.ChangedCopyStatus({ status })),
						),
					)
				},
				ChangedCopyStatus: ({ status }) => $.evolve({ copy: status }),
			})
		},
		subscriptions: () => [
			HtmlSubscription.shortcuts([
				{ key: "/", message: SidebarMessage.PressedSearchKey() },
				{ key: "C", mod: true, shift: true, message: SidebarMessage.PressedCopyLink() },
			]),
		],
		view: (h, model) => {
			const { route } = h.props
			const layer = layerOf(route)
			const entries = entriesOf(route)
			const kinds = new Map(Arr.map(entries, entry => [entry.value, entry.kind]))
			const found = searchFor(entries, model.query)
			const item = ({ value, label }: SearchEntry) => ({ value, label })

			const labelled = (label: string, forId: string) =>
				h.label.class("ml-1 text-sm text-muted-foreground").attr("for", forId).children(label)

			const picker = h.div.class("mt-1 flex items-start gap-2").children(
				h.div.class("flex min-w-0 flex-1 flex-col").children(
					labelled("Current Map", "current-map"),
					Select(h, {
						id: "current-map",
						value: mapId,
						heading: "Available Maps",
						placeholder: "Pick a map",
						options: Arr.map(maps, ({ id, title, state }) => ({
							value: id,
							label: title,
							note: Option.getOrNull(Option.map(state, state => StatusTag(h, { state }))),
						})),
						onPick: mapId => SidebarMessage.PickedMap({ mapId }),
						class: "w-full bg-input/30 hover:bg-input/50",
					}),
				),
				Button(h, { variant: "ghost", size: "icon-sm" })
					.attrs({ "aria-label": "Close Sidebar", "aria-controls": SIDEBAR_ID })
					.on("click", SidebarMessage.PressedClose())
					.children(Icon(h, PanelLeft)),
			)

			const layerPicker =
				layers.length > 1 &&
				h.div.class("flex flex-col").children(
					labelled("Current Layer", "current-layer"),
					Select(h, {
						id: "current-layer",
						value: layer.id,
						heading: "Map Layers",
						placeholder: "Pick a layer",
						options: Arr.map(layers, ({ id, title }) => ({ value: id, label: title })),
						onPick: layerId => SidebarMessage.PickedLayer({ layerId }),
						class: "w-full",
					}),
				)

			// The results list every area, each followed by its markers, so with an empty box the list
			// is the whole map as text.
			const search = Autocomplete(h, {
				key: "search",
				props: {
					open: model.results,
					value: model.query,
					items: Arr.map(entries, item),
					filteredItems: Arr.map(found, item),
					autoHighlight: true,
					openOnInputClick: true,
					sideOffset: 6,
				},
				onEmit: {
					RequestedOpen: () => SidebarMessage.ToggledResults({ open: true }),
					RequestedClose: ({ reason }) =>
						reason === "item-press"
							? SidebarMessage.PickedResult()
							: SidebarMessage.ToggledResults({ open: false }),
					Updated: ({ value }) => SidebarMessage.UpdatedQuery({ value }),
					Highlighted: () => undefined,
					Settled: ({ open }) => SidebarMessage.SettledResults({ open }),
				},
				view: results =>
					h.div.class("contents").children(
						results.inputGroup(InputGroup(h)).children(
							Icon(h, Search, "pointer-events-none ml-2.5 size-4 shrink-0 text-muted-foreground"),
							results.input(
								h.input
									.ref(SearchInput)
									.class(
										"h-full min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-muted-foreground sm:text-sm",
									)
									.attrs({
										type: "text",
										placeholder: "Search the map",
										"aria-label": "Search areas and markers",
										"aria-keyshortcuts": "/",
										autocomplete: "off",
										"data-slot": "input-group-control",
									}),
							),
							results
								.clear({
									element: Button(h, {
										variant: "ghost",
										size: "icon-xs",
										class: "mr-1 text-muted-foreground",
									}).attr("aria-label", "Clear search"),
								})
								?.children(Icon(h, X)) ??
								h.span.class("mr-1.5").children(Shortcut(h, { keys: "/", variant: "ghost" })),
						),
						results.positioner(h.div.class("popup-layer isolate z-50")).children(
							results
								.popup(
									h.div.class(
										cn(
											menuPopupClass,
											"max-h-[min(24rem,var(--available-height))] w-(--anchor-width) overflow-y-auto overscroll-contain",
										),
									),
								)
								.children(
									results
										.empty(h.div.class("p-3 text-center text-sm text-muted-foreground empty:p-0"))
										.children("Nothing on this map matches"),
									results.list(h.div.class("p-1 data-empty:p-0")).children(
										...Arr.map(results.items, ({ value, label }) =>
											results
												.item({
													element: h.div
														.key(value)
														.class(
															cn(
																"cursor-default rounded-md py-1 pr-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground",
																kinds.get(value) === "area"
																	? "pl-1.5 font-medium"
																	: "pl-4 text-foreground/80",
															),
														),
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
								model.results ? `${found.length} ${found.length === 1 ? "result" : "results"}` : "",
							),
					),
			})

			const filterIcon = ({ marker }: Filter) =>
				marker.type === "label"
					? Icon(h, MapPin, "size-8 shrink-0 p-1 text-info")
					: IconImage(h, {
							image: marker.type === "perk" ? "/perks/juggernog-bo6.webp" : iconOf(marker),
							alt: "",
							width: 128,
							height: 128,
							class: cn("size-8 shrink-0", marker.type === "perk" && "p-1"),
						})

			const filterRow = (category: MarkerCategory) => (filter: Filter) => {
				const shown = isShown(route.search, filter.id)
				const id = `${filter.id}-filter`

				return h.li
					.key(filter.id)
					.class("flex items-center gap-3 rounded-md bg-accent px-2 py-2.5 dark:bg-accent/25")
					.children(
						h.div
							.class("flex flex-1 items-center gap-1")
							.children(
								filterIcon(filter),
								Label(h, { class: "leading-5" }).attr("for", id).children(filter.title),
							),
						h.span
							.class(
								cn(
									"min-w-6 text-right text-xs font-semibold tabular-nums transition-opacity",
									countTone[category],
									{ "opacity-35": !shown },
								),
							)
							.children(String(filter.count)),
						Switch(h, {
							id,
							checked: shown,
							onToggle: () => SidebarMessage.ToggledFilter({ id: filter.id }),
							class: "ml-auto",
						}),
					)
			}

			const category = ({ category, filters }: ReturnType<typeof filtersOf>[number]) =>
				Collapsible(h, {
					key: category,
					props: { open: !model.folded.includes(category) },
					onEmit: {
						Toggled: ({ open }) => SidebarMessage.ToggledCategory({ category, open }),
						Settled: () => undefined,
					},
					view: group =>
						group
							.root(h.section.class("relative flex w-full min-w-0 flex-col p-2"))
							.children(
								h.h3.children(
									group
										.trigger(
											h.button.class(
												"group/category mb-2 flex h-8 w-full shrink-0 cursor-pointer items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden hover:bg-accent/50 focus-visible:ring-2",
											),
										)
										.children(
											capitalize(category),
											Icon(
												h,
												ChevronDown,
												"ml-auto size-4 shrink-0 transition-transform group-data-panel-open/category:rotate-180 motion-reduce:transition-none",
											),
										),
								),
								group
									.panel(h.div)
									?.children(
										h.ul
											.class("flex w-full min-w-0 flex-col gap-1 text-sm")
											.children(...Arr.map(filters, filterRow(category))),
									),
							),
				})

			const bulk = (label: string, name: string, message: typeof SidebarMessage.Type) =>
				h.button
					.class(
						"mx-2 flex h-8 w-full cursor-pointer items-center justify-center rounded-md bg-accent p-2 text-sm font-medium ring-sidebar-ring outline-hidden transition-colors hover:bg-primary hover:text-sidebar-accent-foreground focus-visible:ring-2 dark:bg-accent/50 hover:dark:bg-primary",
					)
					.attrs({ type: "button", "aria-label": name })
					.on("click", message)
					.children(label)

			const share = Tooltip(h, {
				key: "share",
				trigger: Button(h, {
					variant: "ghost",
					size: "icon",
					class: cn(
						"text-muted-foreground hover:bg-transparent dark:hover:bg-transparent",
						copyStatusClass(model.copy),
					),
				})
					.attr("aria-label", `Copy URL. Keyboard shortcut: ${shortcutLabel(COPY_SHORTCUT)}`)
					.on("click", SidebarMessage.PressedCopyLink())
					.children(CopyStatusIcon(h, { status: model.copy, icon: Link2, class: "size-4" })),
				content: TooltipShortcut(h, { label: "Copy URL", keys: COPY_SHORTCUT }),
			})

			return h.div
				.class("flex size-full flex-col bg-background text-sidebar-foreground")
				.children(
					h.div.class("flex flex-col gap-4 border-b p-2").children(picker, layerPicker, search),
					h.div
						.class(
							"flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-scrollbar [&::-webkit-scrollbar-thumb:hover]:bg-scrollbar-hover [&::-webkit-scrollbar-track]:bg-background",
						)
						.children(
							h.div
								.class("mt-4 flex w-full items-center justify-center")
								.children(
									bulk("Show all", "Show All Markers", SidebarMessage.ShowedAll()),
									bulk("Hide all", "Hide All Markers", SidebarMessage.HidAll()),
								),
							...Arr.map(filtersOf(layer), category),
						),
					h.div
						.class("border-t px-2 py-6")
						.children(
							h.div
								.class("flex items-center justify-evenly text-muted-foreground")
								.children(
									Socials(h, { class: "contents" }),
									Separator(h, { orientation: "vertical", class: "min-h-5" }),
									share,
									h.span
										.class("sr-only")
										.attr("role", "status")
										.children(copyAnnouncement[model.copy]),
								),
						),
				)
		},
	})
}
