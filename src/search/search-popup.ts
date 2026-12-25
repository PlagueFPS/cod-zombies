import { cn } from "cn"
import { Array as Arr, Data, Effect, Option, Predicate, Schema, String as Str } from "effect"
import { Command, Router, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import {
	Autocomplete,
	Dialog,
	VirtualList,
	VirtualListScrollTarget,
	VirtualListScrollTo,
} from "effect/ui/kit"
import {
	ArrowDown,
	ArrowUp,
	Book,
	BookText,
	Brain,
	Component as ComponentIcon,
	CornerDownLeft,
	Map,
	Search,
} from "lucide"
import { Icon } from "@/components/icons/icon"
import { Shortcut } from "@/components/shortcut"
import { Input } from "@/components/ui/input"
import { AppRoute } from "@/routes"

export const SearchItem = Schema.Struct({
	value: Schema.String,
	label: Schema.String,
	group: Schema.String,
})

export type SearchItem = typeof SearchItem.Type

const Results = UiSchema.TaggedEnum({
	Loading: {},
	Failed: {},
	Loaded: { items: Schema.Array(SearchItem) },
})

type Results = typeof Results.Type

const itemsOf = (results: Results) => (Predicate.isTagged(results, "Loaded") ? results.items : [])

const sectionIcons = [
	["/main-quests/", BookText],
	["/side-quests/", Book],
	["/relics/", ComponentIcon],
	["/bestiary/", Brain],
	["/maps/", Map],
] as const

const iconOf = (href: string) =>
	Arr.findFirst(sectionIcons, ([section]) => Str.startsWith(section)(href)).pipe(
		Option.map(([, icon]) => icon),
	)

/** One row of the drawn list: a group's label, a result, or the line after a group. */
type Row = Data.TaggedEnum<{
	Label: { readonly group: string }
	Result: { readonly value: string; readonly label: string; readonly group: number }
	Line: { readonly group: string }
}>

const Row = Data.taggedEnum<Row>()

const rowsOf = (
	groups: ReadonlyArray<{
		readonly key?: string | undefined
		readonly items: ReadonlyArray<{ readonly value: string; readonly label: string }>
	}>,
): ReadonlyArray<Row> =>
	Arr.flatMap(groups, ({ key = "", items }, index) => [
		Row.Label({ group: key }),
		...Arr.map(items, ({ value, label }) => Row.Result({ value, label, group: index })),
		...(index < groups.length - 1 ? [Row.Line({ group: key })] : []),
	])

const keyOf = Row.$match({
	Label: ({ group }) => `group ${group}`,
	Result: ({ value }) => value,
	Line: ({ group }) => `after ${group}`,
})

const SM = "(min-width: 40rem)"

// The list's padding, kept clear around a result the keys bring into view, as `scroll-padding` would.
const EDGE = 8

// The rows' heights in pixels, as their classes draw them. A result is taller below `sm`.
const sizeOf = (wide: boolean) =>
	Row.$match({
		Label: () => 28,
		Result: () => (wide ? 32 : 36),
		Line: () => 17,
	})

const ResultsEvents = UiSchema.TaggedEnum({
	ChangedQuery: { query: Schema.String },
	HighlightedResult: { href: Schema.NullOr(Schema.String), moved: Schema.Boolean },
	PickedResult: { hrefs: Schema.Array(Schema.String) },
	RequestedClose: {},
})

const ResultsMessage = UiSchema.TaggedEnum({
	LoadedResults: { results: Results },
	ChangedWidth: { wide: Schema.Boolean },
	Typed: { query: Schema.String },
	Highlighted: { href: Schema.NullOr(Schema.String), index: Schema.Finite, reveal: Schema.Boolean },
	Touched: { href: Schema.String },
	Picked: { label: Schema.String },
	PressedEscape: {},
})

const LoadResults = Command.make("LoadSearchResults", {}, () =>
	Effect.tryPromise(() => import("./search-items")).pipe(
		Effect.match({
			onFailure: () => Results.Failed(),
			onSuccess: ({ getSearchItems }) => Results.Loaded({ items: getSearchItems() }),
		}),
		Effect.map(results => ResultsMessage.LoadedResults({ results })),
	),
)

const highlightedResult = (results: Results, href: string | null) =>
	ResultsEvents.HighlightedResult({ href, moved: href !== (itemsOf(results)[0]?.value ?? null) })

const emptyMessage = Results.match({
	Loading: () => "Loading…",
	Failed: () => "Search failed to load.",
	Loaded: () => "No results found.",
})

const SearchResults = Html.component({
	name: "SearchResults",
	props: Schema.Struct({ query: Schema.String, id: Schema.String }),
	model: Schema.Struct({
		results: Results,
		wide: Schema.Boolean,
		highlighted: Schema.Finite,
		scroll: Schema.NullOr(VirtualListScrollTo),
	}),
	message: ResultsMessage,
	events: ResultsEvents,
	restore: false,
}).make({
	init: $ =>
		$.set({
			results: Results.Loading(),
			wide: true,
			highlighted: -1,
			scroll: null,
		}).run(LoadResults.make()),
	update: {
		LoadedResults: ($, { results }) => $.evolve({ results }),
		ChangedWidth: ($, { wide }) => $.evolve({ wide }),
		Typed: ($, { query }) => $.emit(ResultsEvents.ChangedQuery({ query })),
		Highlighted: ($, { href, index, reveal }) => {
			const highlighted = $.evolve({ highlighted: index })

			if (href === null || !reveal)
				return highlighted.emit(highlightedResult($.model.results, href))

			// The first result brings its group's label too. Others keep the padding clear on the side they come from.
			const target =
				index === 0
					? VirtualListScrollTarget.Offset({ offset: 0 })
					: VirtualListScrollTarget.Key({
							key: href,
							offset: index > $.model.highlighted ? EDGE : -EDGE,
						})

			return highlighted
				.evolve({
					scroll: {
						target,
						align: "nearest",
						behavior: "instant",
						id: Number($.model.scroll?.id ?? 0) + 1,
					},
				})
				.emit(highlightedResult($.model.results, href))
		},
		Touched: ($, { href }) => $.emit(highlightedResult($.model.results, href)),
		Picked: ($, { label }) => {
			const hrefs = Arr.map(
				Arr.filter(itemsOf($.model.results), item => item.label === label),
				({ value }) => value,
			)

			return Arr.isArrayNonEmpty(hrefs) ? $.emit(ResultsEvents.PickedResult({ hrefs })) : $.model
		},
		PressedEscape: $ => $.emit(ResultsEvents.RequestedClose()),
	},
	subscriptions: () => [
		HtmlSubscription.onMediaQuery(SM, wide => ResultsMessage.ChangedWidth({ wide })),
	],
	view: (h, { results, wide, scroll }) => {
		const { query } = h.props

		return Autocomplete(h, {
			props: {
				open: true,
				inline: true,
				value: query,
				items: itemsOf(results),
				autoHighlight: "always",
				keepHighlight: true,
				virtualized: true,
			},
			onEmit: {
				RequestedOpen: () => undefined,
				// A pick asks to change the text, then to close. With the whole title typed
				// there is nothing to change, so only the close tells of it.
				RequestedClose: ({ reason }) => {
					if (reason === "item-press") return ResultsMessage.Picked({ label: query })

					// The list takes Escape for itself, so the dialog around it doesn't hear it.
					return reason === "escape-key" ? ResultsMessage.PressedEscape() : undefined
				},
				Settled: () => undefined,
				// The pointer is already on what it highlights.
				Highlighted: ({ value, index, reason }) =>
					ResultsMessage.Highlighted({ href: value, index, reveal: reason !== "pointer" }),
				Updated: ({ value, reason }) =>
					reason === "item-press"
						? ResultsMessage.Picked({ label: value })
						: ResultsMessage.Typed({ query: value }),
			},
			view: search => {
				const rows = rowsOf(search.groups)
				const groupId = (group: number) => `${h.props.id}-group-${group}`

				const panel = h.div.class(
					cn(
						"relative -mx-px h-81.25 min-h-0 rounded-t-xl border border-b-0 bg-popover bg-clip-padding shadow-xs/5 [clip-path:inset(0_1px)] before:pointer-events-none before:absolute before:inset-0 before:rounded-t-[calc(var(--radius-xl)-1px)] pointer-coarse:-mb-px pointer-coarse:rounded-b-2xl pointer-coarse:[clip-path:inset(0_1px_1px_1px_round_0_0_calc(var(--radius-2xl)-1px)_calc(var(--radius-2xl)-1px))]",
					),
				)

				return h.div.class(cn("contents")).children(
					h.div.class(cn("px-2.5 py-1.5")).children(
						h.div.class(cn("relative w-full text-foreground")).children(
							h.div
								.class(
									cn(
										"pointer-events-none absolute inset-y-0 start-px z-10 flex items-center ps-[calc(--spacing(3)-1px)] opacity-80 [&_svg]:-mx-0.5",
									),
								)
								.attr("aria-hidden", "true")
								.children(Icon(h, Search, cn("size-4.5 sm:size-4"))),
							Input(h, {
								size: "lg",
								class: cn(
									"border-transparent! bg-transparent! shadow-none *:ps-[calc(--spacing(8.5)-1px)] before:hidden has-focus-visible:ring-0 sm:*:ps-[calc(--spacing(8)-1px)]",
								),
								control: search.input(
									h.input.attrs({
										placeholder: "Search quests, relics, zombies, maps",
										enterkeyhint: "search",
										"aria-label": "Search",
									}),
								),
							}),
						),
					),
					panel.children(
						search
							.empty(
								h.div.class(
									cn(
										"text-center text-base text-muted-foreground not-empty:p-2 not-empty:py-6 sm:text-sm",
									),
								),
							)
							.children(emptyMessage(results)),
						// A result's group label may be scrolled out of the list, so each result is described by one of these.
						h.div
							.attr("hidden", "")
							.children(
								...Arr.map(search.groups, ({ key = "" }, group) =>
									h.div.key(key).id(groupId(group)).children(key),
								),
							),
						VirtualList(h, {
							props: {
								count: rows.length,
								itemSize: 32,
								sizes: Arr.map(rows, sizeOf(wide)),
								measure: false,
								keys: Arr.map(rows, keyOf),
								initialCount: 14,
								overscan: 4,
								dataset: query,
								scrollTo: scroll ?? undefined,
							},
							view: virtual =>
								search
									.list(
										virtual.viewport(
											h.div.class(
												cn(
													"size-full min-h-0 scroll-fade-y overflow-y-auto overscroll-contain not-data-empty:p-2",
												),
											),
										),
									)
									.children(
										virtual.list(h.div.attr("role", "none")).children(
											...Arr.map(virtual.items, index => {
												// Each row is presentational, so the list's count of rows isn't read as the results'.
												const element = virtual.item({
													element: h.div.key(keyOf(rows[index]!)).attr("role", "none"),
													index,
												})

												return Row.$match(rows[index]!, {
													Label: ({ group }) =>
														element
															.class(cn("px-2 py-1.5 text-xs font-medium text-muted-foreground"))
															.attr("aria-hidden", "true")
															.children(group),
													Line: () =>
														element
															.class(cn("px-2 py-2"))
															.attr("aria-hidden", "true")
															.children(h.div.class(cn("h-px bg-border"))),
													Result: ({ value, label, group }) =>
														element.children(
															search
																.item({
																	element: h.div.class(
																		cn(
																			"flex h-full min-h-8 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-base outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground sm:min-h-7 sm:text-sm",
																		),
																	),
																	value,
																})
																.attr("aria-describedby", groupId(group))
																// A tap highlights nothing, so it says which of two equal titles it's on.
																.on("pointerdown", ResultsMessage.Touched({ href: value }))
																.children(
																	Option.match(iconOf(value), {
																		onNone: () => null,
																		onSome: icon =>
																			Icon(h, icon, cn("size-4 shrink-0 text-muted-foreground")),
																	}),
																	h.span.class(cn("truncate")).children(label),
																),
														),
												})
											}),
										),
									),
						}),
					),
				)
			},
		})
	},
})

export const SearchPopupEvents = UiSchema.TaggedEnum({ RequestedClose: {} })

const Message = UiSchema.TaggedEnum({
	RequestedClose: {},
	ChangedQuery: { query: Schema.String },
	HighlightedResult: { href: Schema.NullOr(Schema.String), moved: Schema.Boolean },
	PickedResult: { hrefs: Schema.Array(Schema.String) },
	Settled: { open: Schema.Boolean },
})

export const SearchPopup = Html.component({
	name: "SearchPopup",
	props: Schema.Struct({ open: Schema.Boolean, id: Schema.String }),
	model: Schema.Struct({
		query: Schema.String,
		highlighted: Schema.NullOr(Schema.String),
		moved: Schema.Boolean,
		generation: Schema.Finite,
	}),
	message: Message,
	events: SearchPopupEvents,
	restore: false,
}).make({
	init: () => ({ query: "", highlighted: null, moved: false, generation: 0 }),
	update: {
		RequestedClose: $ => $.emit(SearchPopupEvents.RequestedClose()),
		ChangedQuery: ($, { query }) => $.evolve({ query, moved: true }),
		HighlightedResult: ($, { href, moved }) =>
			$.evolve({ highlighted: href, moved: $.model.moved || moved }),
		PickedResult: ($, { hrefs }) => {
			if (!$.props.open) return $.model

			return Arr.findFirst(hrefs, href => href === $.model.highlighted).pipe(
				Option.orElse(() => Arr.head(hrefs)),
				Option.flatMap(href => AppRoute.parse(href)),
				Option.match({
					onNone: () => $.model,
					onSome: route =>
						$.emit(SearchPopupEvents.RequestedClose()).run(
							Router.push(AppRoute, route).pipe(Command.asNoop),
						),
				}),
			)
		},
		Settled: ($, { open }) =>
			open
				? $.model
				: $.evolve({
						query: "",
						highlighted: null,
						moved: false,
						generation: $.model.moved ? $.model.generation + 1 : $.model.generation,
					}),
	},
	view: (h, { query, generation }) =>
		Dialog(h, {
			props: { open: h.props.open, id: h.props.id, keepMounted: true },
			onEmit: {
				RequestedOpen: () => undefined,
				RequestedClose: () => Message.RequestedClose(),
				Settled: ({ open }) => Message.Settled({ open }),
			},
			view: dialog =>
				h.div.class(cn("contents")).children(
					dialog.portal(h.div.class(cn("dialog-layer")))?.children(
						dialog.backdrop(h.div.class(cn("fixed inset-0 z-50 bg-black/32 backdrop-blur-sm"))),
						h.div
							.class(
								cn(
									"fixed inset-0 z-50 flex flex-col items-center px-4 py-[max(--spacing(4),4vh)] sm:py-[10vh]",
								),
							)
							.children(
								dialog
									.popup(
										h.div.class(
											cn(
												"relative flex max-h-105 min-h-0 w-full max-w-xl min-w-0 flex-col rounded-2xl border bg-popover text-popover-foreground shadow-lg/5 outline-none not-dark:bg-clip-padding before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:bg-muted/72 before:shadow-[0_1px_--theme(--color-black/6%)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
											),
										),
									)
									.children(
										dialog.title(h.h2.class(cn("sr-only"))).children("Search"),
										SearchResults(h, {
											key: String(generation),
											props: { query, id: `${h.props.id}-results` },
											onEmit: {
												ChangedQuery: ({ query }) => Message.ChangedQuery({ query }),
												HighlightedResult: ({ href, moved }) =>
													Message.HighlightedResult({ href, moved }),
												PickedResult: ({ hrefs }) => Message.PickedResult({ hrefs }),
												RequestedClose: () => Message.RequestedClose(),
											},
										}),
										h.div
											.class(
												cn(
													"relative z-10 flex items-center justify-between gap-2 rounded-b-[calc(var(--radius-2xl)-1px)] border-t px-5 py-3 text-xs text-muted-foreground pointer-coarse:hidden",
												),
											)
											.children(
												h.div
													.class(cn("flex items-center gap-4"))
													.children(
														h.div
															.class(cn("flex items-center gap-2"))
															.children(
																Shortcut(h, { variant: "outline", keys: [ArrowDown, ArrowUp] }),
																h.span.children("Navigate"),
															),
														h.div
															.class(cn("flex items-center gap-2"))
															.children(
																Shortcut(h, { variant: "outline", keys: [CornerDownLeft] }),
																h.span.children("Open"),
															),
													),
												h.div
													.class(cn("flex items-center gap-2"))
													.children(
														Shortcut(h, { variant: "outline", keys: "Escape" }),
														h.span.children("Close"),
													),
											),
									),
							),
					),
				),
		}),
})
