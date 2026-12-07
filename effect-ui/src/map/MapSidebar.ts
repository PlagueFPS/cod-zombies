import type { MapMarker } from "@/map-configs/markers"
import { Array as Arr, Effect, Schema, String as Str } from "effect"
import { Command, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Collapsible, NavigationLinks, Switch } from "effect/ui/kit"
import { AppRoute, MapRoute, layerHref } from "../routes"
import { filterIdsOf, hiddenOf, searchOf, toggle } from "./filters"
import { MapId, allLayers, layerOf, maps } from "./maps"
import { CATEGORIES, filtersOf, iconOf, type Filter } from "./places"

export const SIDEBAR_ID = "map-sidebar"

const Category = Schema.Literals(CATEGORIES)

const SidebarMessage = UiSchema.TaggedEnum({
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

/**
 * The map's sidebar: the maps, the layers, a switch for each kind of marker, and a link to share
 * what it shows. The filters live in the URL, so the sidebar keeps only which groups are folded.
 */
export const MapSidebar = Html.component({
	name: "MapSidebar",
	props: Schema.Struct({ route: MapRoute, layerId: Schema.String, open: Schema.Boolean }),
	model: Schema.Struct({
		folded: Schema.Array(Category),
		copy: Schema.Literals(["idle", "copied", "failed"]),
	}),
	message: SidebarMessage,
}).make({
	init: () => ({ folded: [], copy: "idle" }),
	update: ($, message) => {
		const layer = layerOf({ mapId: $.props.route.params.mapId, layerId: $.props.layerId })
		const all = filterIdsOf(layer.markers)
		const hidden = hiddenOf($.props.route.search, all)

		const show = (next: ReadonlySet<string>) =>
			$.run(Router.patchSearch(AppRoute, $.props.route, searchOf(next, all)).pipe(Command.asNoop))

		return SidebarMessage.match(message, {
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
	view: (h, model) => {
		const { route, layerId } = h.props
		const { mapId } = route.params
		const layer = layerOf({ mapId, layerId })
		const hidden = hiddenOf(route.search, filterIdsOf(layer.markers))
		const layers = allLayers(mapId)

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
