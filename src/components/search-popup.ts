import { Array as Arr, Effect, Option, Predicate, Schema, String as Str } from "effect"
import { Command, Mount, Router, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Autocomplete, Dialog } from "effect/ui/kit"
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
import { Icon } from "@/components/icon"
import { Shortcut } from "@/components/shortcut"
import { Input } from "@/components/ui/input"
import { AppRoute } from "@/routes"

/** A page the search finds. `value` is its address. */
const SearchItem = Schema.Struct({
	value: Schema.String,
	label: Schema.String,
	group: Schema.String,
})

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

/** Ends once the frame it started in has painted. */
export const AfterPaint = Mount.make("AfterPaint", {}, (_: HTMLElement) =>
	Effect.callback<void>(resume => {
		const frame = requestAnimationFrame(() => resume(Effect.void))

		return Effect.sync(() => cancelAnimationFrame(frame))
	}).pipe(
		// A frame's callbacks run before it paints. A timer after them runs after.
		Effect.andThen(Effect.sleep("1 millis")),
	),
)

const ResultsEvents = UiSchema.TaggedEnum({
	ChangedQuery: { query: Schema.String },
	/** `moved` when it's another than the first result, which the list starts on. */
	HighlightedResult: { href: Schema.NullOr(Schema.String), moved: Schema.Boolean },
	/** Every result with the picked title: a quest and a relic can share one. */
	PickedResult: { hrefs: Schema.Array(Schema.String) },
	RequestedClose: {},
})

const ResultsMessage = UiSchema.TaggedEnum({
	LoadedResults: { results: Results },
	/** The empty dialog has painted, so the results can follow. */
	Painted: {},
	Typed: { query: Schema.String },
	Highlighted: { href: Schema.NullOr(Schema.String) },
	Picked: { label: Schema.String },
	PressedEscape: {},
})

const LoadResults = Command.make("LoadSearchResults", {}, () =>
	Effect.tryPromise(() => import("../utils/search-items")).pipe(
		Effect.match({
			onFailure: () => Results.Failed(),
			onSuccess: ({ getSearchItems }) => Results.Loaded({ items: getSearchItems() }),
		}),
		Effect.map(results => ResultsMessage.LoadedResults({ results })),
	),
)

const emptyMessage = (results: Results, painted: boolean) =>
	Results.match(results, {
		Loading: () => "Loading…",
		Failed: () => "Search failed to load.",
		// Nothing until the results have had their frame, so "No results" never shows before them.
		Loaded: () => (painted ? "No results found." : null),
	})

/**
 * The field and the results. A component of its own, so the dialog opening and closing around it,
 * which changes none of its props, draws none of the results again.
 */
const SearchResults = Html.component({
	name: "SearchResults",
	props: Schema.Struct({ query: Schema.String }),
	model: Schema.Struct({
		/** False until the empty dialog has painted: the results would hold that frame back. */
		painted: Schema.Boolean,
		results: Results,
	}),
	message: ResultsMessage,
	events: ResultsEvents,
	restore: false,
}).make({
	init: $ => $.set({ painted: false, results: Results.Loading() }).run(LoadResults.make()),
	update: {
		LoadedResults: ($, { results }) => $.evolve({ results }),
		Painted: $ => $.evolve({ painted: true }),
		Typed: ($, { query }) => $.emit(ResultsEvents.ChangedQuery({ query })),
		Highlighted: ($, { href }) =>
			$.emit(
				ResultsEvents.HighlightedResult({
					href,
					moved: href !== (itemsOf($.model.results)[0]?.value ?? null),
				}),
			),
		Picked: ($, { label }) => {
			const hrefs = Arr.map(
				Arr.filter(itemsOf($.model.results), item => item.label === label),
				({ value }) => value,
			)

			return Arr.isArrayNonEmpty(hrefs) ? $.emit(ResultsEvents.PickedResult({ hrefs })) : $.model
		},
		PressedEscape: $ => $.emit(ResultsEvents.RequestedClose()),
	},
	view: (h, { painted, results }) => {
		const { query } = h.props

		return Autocomplete(h, {
			props: {
				open: true,
				inline: true,
				value: query,
				items: painted ? itemsOf(results) : [],
				autoHighlight: "always",
				keepHighlight: true,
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
				Highlighted: ({ value }) => ResultsMessage.Highlighted({ href: value }),
				Updated: ({ value, reason }) =>
					reason === "item-press"
						? ResultsMessage.Picked({ label: value })
						: ResultsMessage.Typed({ query: value }),
			},
			view: search => {
				// One height for loading, results, and no results, so the footer never moves while typing.
				// On touch the footer is hidden, so the panel takes the dialog's rounded bottom.
				const panel = h.div.class(
					"relative -mx-px h-81.25 min-h-0 rounded-t-xl border border-b-0 bg-popover bg-clip-padding shadow-xs/5 [clip-path:inset(0_1px)] before:pointer-events-none before:absolute before:inset-0 before:rounded-t-[calc(var(--radius-xl)-1px)] pointer-coarse:-mb-px pointer-coarse:rounded-b-2xl pointer-coarse:[clip-path:inset(0_1px_1px_1px_round_0_0_calc(var(--radius-2xl)-1px)_calc(var(--radius-2xl)-1px))]",
				)

				return h.div.class("contents").children(
					h.div.class("px-2.5 py-1.5").children(
						h.div.class("relative w-full text-foreground").children(
							h.div
								.class(
									"pointer-events-none absolute inset-y-0 start-px z-10 flex items-center ps-[calc(--spacing(3)-1px)] opacity-80 [&_svg]:-mx-0.5",
								)
								.attr("aria-hidden", "true")
								.children(Icon(h, Search, "size-4.5 sm:size-4")),
							Input(h, {
								size: "lg",
								class:
									"border-transparent! bg-transparent! shadow-none before:hidden has-focus-visible:ring-0 *:ps-[calc(--spacing(8.5)-1px)] sm:*:ps-[calc(--spacing(8)-1px)]",
								// The first field in the dialog, so it takes focus as the dialog opens.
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
					(painted
						? panel
						: panel.onMount(AfterPaint().pipe(Mount.map(() => ResultsMessage.Painted())))
					).children(
						search
							.empty(
								h.div.class(
									"text-center text-base text-muted-foreground not-empty:p-2 not-empty:py-6 sm:text-sm",
								),
							)
							.children(emptyMessage(results, painted)),
						search
							.list(
								h.div.class(
									"size-full min-h-0 scroll-fade-y overflow-y-auto overscroll-contain not-empty:scroll-py-2 not-empty:p-2",
								),
							)
							.children(
								...Arr.flatMap(search.groups, ({ key = "", items }, index) => [
									search
										.group({
											element: h.div
												.key(key)
												.class(
													"[content-visibility:auto] [contain-intrinsic-size:auto_220px] [[role=group]+&]:mt-1.5",
												),
											group: key,
										})
										.children(
											search
												.groupLabel({
													element: h.div.class(
														"px-2 py-1.5 text-xs font-medium text-muted-foreground",
													),
													group: key,
												})
												.children(key),
											...Arr.map(items, ({ value, label }) =>
												search
													.item({
														element: h.div.class(
															"flex min-h-8 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-base outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground sm:min-h-7 sm:text-sm",
														),
														value,
													})
													// A tap highlights nothing, so it says which of two equal titles it's on.
													.on("pointerdown", ResultsMessage.Highlighted({ href: value }))
													.children(
														Option.match(iconOf(value), {
															onNone: () => null,
															onSome: icon =>
																Icon(h, icon, "size-4 shrink-0 text-muted-foreground"),
														}),
														label,
													),
											),
										),
									index < search.groups.length - 1 &&
										h.div.key(`after ${key}`).class("mx-2 my-2 h-px bg-border"),
								]),
							),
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

/** The site search's dialog. It stays in the page once opened, so opening it again builds nothing. */
export const SearchPopup = Html.component({
	name: "SearchPopup",
	props: Schema.Struct({ open: Schema.Boolean, id: Schema.String }),
	model: Schema.Struct({
		query: Schema.String,
		highlighted: Schema.NullOr(Schema.String),
		/** Whether the list has left where it starts: text typed, or another result highlighted. */
		moved: Schema.Boolean,
		/** Part of the results' key. A new one starts them over, highlight and scroll included. */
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

			// Of two equal titles, the highlight tells which one was picked.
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
		// Each open starts with an empty search at the top of the list. The list starts over while
		// hidden, so opening again finds it ready.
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
				h.div.class("contents").children(
					dialog.portal(h.div.class("dialog-layer"))?.children(
						dialog.backdrop(h.div.class("fixed inset-0 z-50 bg-black/32 backdrop-blur-sm")),
						h.div
							.class(
								"fixed inset-0 z-50 flex flex-col items-center px-4 py-[max(--spacing(4),4vh)] sm:py-[10vh]",
							)
							.children(
								dialog
									.popup(
										h.div.class(
											"relative flex max-h-105 min-h-0 w-full max-w-xl min-w-0 flex-col rounded-2xl border bg-popover text-popover-foreground shadow-lg/5 outline-none not-dark:bg-clip-padding before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:bg-muted/72 before:shadow-[0_1px_--theme(--color-black/6%)] dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
										),
									)
									.children(
										dialog.title(h.h2.class("sr-only")).children("Search"),
										SearchResults(h, {
											key: String(generation),
											props: { query },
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
												"relative z-10 flex items-center justify-between gap-2 rounded-b-[calc(var(--radius-2xl)-1px)] border-t px-5 py-3 text-xs text-muted-foreground pointer-coarse:hidden",
											)
											.children(
												h.div
													.class("flex items-center gap-4")
													.children(
														h.div
															.class("flex items-center gap-2")
															.children(
																Shortcut(h, { variant: "outline", keys: [ArrowDown, ArrowUp] }),
																h.span.children("Navigate"),
															),
														h.div
															.class("flex items-center gap-2")
															.children(
																Shortcut(h, { variant: "outline", keys: [CornerDownLeft] }),
																h.span.children("Open"),
															),
													),
												h.div
													.class("flex items-center gap-2")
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
