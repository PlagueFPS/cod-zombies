import type { MapConfig } from "@/data/interactive-map"
import type { MarkerCategory } from "@/map-configs/markers"
import type { Drawn } from "@/types/view"
import { cn } from "cn"
import { Array as Arr, Effect, Option, Schema, Stream } from "effect"
import { Command, Mount, Router, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { Collapsible } from "effect/ui/kit"
import { Check, ChevronDown, Link2, MapPin, PanelLeft } from "lucide"
import { CopyStatus, CopyStatusIcon, copyStatusClass, CopyText } from "@/components/copy-feedback"
import { StatusTag } from "@/components/custom-badges"
import { Icon } from "@/components/icon"
import { IconImage } from "@/components/icon-image"
import { shortcutLabel } from "@/components/shortcut"
import { Socials } from "@/components/socials"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { collapsiblePanelClass } from "@/components/ui/collapsible"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"
import { Tooltip } from "@/components/ui/tooltip"
import { getInteractiveMaps } from "@/data/interactive-map"
import { classTable } from "@/lib/class-table"
import { hideAll, isShown, shareable, showAll, type MapFilters } from "@/map/filters"
import { findLayer, uniqueMarkerIds } from "@/map/markers"
import { CATEGORIES, filtersOf, iconOf, type Filter } from "@/map/places"
import { MapRoute, ToggleFilter } from "@/map/toggle-filter"
import { AppRoute } from "@/routes"
import { isComingSoon } from "@/utils/content-state"
import { scrollListToItem } from "@/utils/scroll-list-to-item"
import { capitalize } from "@/utils/shared-functions"

/** What the sidebar asks of the page. */
export const SidebarEvents = UiSchema.TaggedEnum({
	RequestedClose: {},
})

const Category = Schema.Literals(CATEGORIES)

const SidebarMessage = UiSchema.TaggedEnum({
	PickedLayer: { layerId: Schema.String },
	PressedClose: {},
	ToggledFilter: { id: Schema.String },
	ShowedAll: {},
	HidAll: {},
	ToggledCategory: { category: Category, open: Schema.Boolean },
	PressedCopyLink: {},
	ChangedCopyStatus: { status: CopyStatus },
})

/** Keeps the row a list is on in the middle of it, so the rows around it show too. */
const CenterCurrentRow = Mount.make(
	"CenterCurrentRow",
	{ args: { current: Schema.String } },
	(list: HTMLElement, _, changes) =>
		Stream.runForEach(Stream.zipWithIndex(changes), ([, change]) =>
			Effect.sync(() => {
				const row = list.querySelector<HTMLElement>("[aria-current]")

				if (row !== null) scrollListToItem(row, list.closest("nav"), { smooth: change > 0 })
			}),
		).pipe(Effect.andThen(Effect.never)),
)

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

	return Html.component({
		name: "MapSidebar",
		props: Schema.Struct({ route: MapRoute }),
		model: Schema.Struct({
			folded: Schema.Array(Category),
			copy: CopyStatus,
		}),
		message: SidebarMessage,
		events: SidebarEvents,
		restore: false,
	}).make({
		init: () => ({ folded: [], copy: "idle" }),
		update: ($, message) => {
			const { route } = $.props
			const ids = uniqueMarkerIds(layerOf(route).markers)

			const search = (patch: Partial<MapRoute["search"]>) =>
				$.run(Router.patchSearch(AppRoute, route, patch).pipe(Command.asNoop))

			const filter = ({ include, exclude }: MapFilters) => search({ include, exclude })

			return SidebarMessage.match(message, {
				PickedLayer: ({ layerId }) =>
					search({ layer: layerId === layers[0]?.id ? undefined : layerId }),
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
				{ key: "C", mod: true, shift: true, message: SidebarMessage.PressedCopyLink() },
			]),
		],
		view: (h, model) => {
			const { route } = h.props
			const layer = layerOf(route)

			const list = (
				title: string,
				current: string,
				rows: ReadonlyArray<Drawn<typeof SidebarMessage.Type>>,
			) =>
				h.nav.attr("aria-label", title).children(
					ScrollArea(h, {
						key: title,
						fade: true,
						// Three rows, and the rest by scrolling.
						class:
							"flex max-h-[calc(3*var(--row))] flex-col overflow-hidden [--row:2rem] pointer-coarse:[--row:2.5rem]",
						content: h.ul.onMount(CenterCurrentRow({ current })).children(...rows),
					}),
				)

			const rowClass = (isCurrent: boolean) =>
				cn(
					"flex h-(--row) w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
					isCurrent
						? "bg-accent font-medium dark:bg-accent/50"
						: "text-muted-foreground hover:bg-accent/50 hover:text-foreground dark:hover:bg-accent/25",
				)

			const currentIcon = (isCurrent: boolean) =>
				isCurrent && Icon(h, Check, "ml-auto size-4 shrink-0 text-primary")

			const listTitle = (title: string) =>
				h.span.class("px-2 text-xs font-medium text-sidebar-foreground/70").children(title)

			const mapList = h.div.class("flex flex-col gap-1").children(
				h.div
					.class("flex items-center justify-between")
					.children(
						listTitle("Maps"),
						Button(h, { variant: "ghost", size: "icon-sm" })
							.attrs({ "aria-label": "Close Sidebar" })
							.on("click", SidebarMessage.PressedClose())
							.children(Icon(h, PanelLeft)),
					),
				list(
					"Maps",
					mapId,
					Arr.map(maps, ({ id, title, state }) =>
						h.li.key(id).children(
							h.a
								.attrs({
									href: `/maps/${id}`,
									"aria-current": id === mapId ? "page" : undefined,
								})
								.class(rowClass(id === mapId))
								.children(
									h.span.class("truncate").children(title),
									Option.getOrNull(Option.map(state, state => StatusTag(h, { state }))),
									currentIcon(id === mapId),
								),
						),
					),
				),
			)

			const layerList =
				layers.length > 1 &&
				h.div.class("flex flex-col gap-1").children(
					listTitle("Layers"),
					list(
						"Layers",
						layer.id,
						Arr.map(layers, ({ id, title }) =>
							h.li.key(id).children(
								h.button
									.attrs({ type: "button", "aria-current": id === layer.id ? "true" : undefined })
									.on("click", SidebarMessage.PickedLayer({ layerId: id }))
									.class(rowClass(id === layer.id))
									.children(h.span.class("truncate").children(title), currentIcon(id === layer.id)),
							),
						),
					),
				)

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
					.class(
						cn(
							"flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors",
							shown ? "bg-accent dark:bg-accent/25" : "bg-accent/40 dark:bg-accent/10",
						),
					)
					.children(
						h.div.class("flex flex-1 items-center gap-1").children(
							h.span
								.class(cn("transition-[opacity,filter]", !shown && "opacity-40 grayscale"))
								.children(filterIcon(filter)),
							Label(h, {
								class: cn("leading-5 transition-colors", !shown && "text-muted-foreground"),
							})
								.attr("for", id)
								.children(filter.title),
						),
						h.span
							.class(
								cn(
									"min-w-6 text-right text-xs font-semibold tabular-nums transition-colors",
									shown ? countTone[category] : "text-muted-foreground",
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
												"ml-auto size-4 shrink-0 transition-transform duration-200 ease-out group-data-panel-open/category:rotate-180 motion-reduce:transition-none",
											),
										),
								),
								group
									.panel(h.div.class(collapsiblePanelClass))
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

			return (
				h.div
					// On a phone held sideways the lists would leave the filters no room, so it all scrolls as one.
					.class(
						"flex size-full flex-col bg-background text-sidebar-foreground [@media(max-height:30rem)]:overflow-y-auto",
					)
					.children(
						h.div.class("flex flex-col gap-4 border-b p-2").children(mapList, layerList),
						h.div
							.class(
								"flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain [@media(max-height:30rem)]:flex-none [@media(max-height:30rem)]:overflow-visible [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-scrollbar [&::-webkit-scrollbar-thumb:hover]:bg-scrollbar-hover [&::-webkit-scrollbar-track]:bg-background",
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
			)
		},
	})
}
