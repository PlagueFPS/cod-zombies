import { Array as Arr, Effect, Option, Predicate, Schema, String as Str } from "effect"
import { Command, Router, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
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
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { AppRoute } from "@/routes"

/** A page the search finds. `value` is its address. */
export const SearchItem = Schema.Struct({
	value: Schema.String,
	label: Schema.String,
	group: Schema.String,
})

export type SearchItem = typeof SearchItem.Type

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

const Results = UiSchema.TaggedEnum({
	NotLoaded: {},
	Loading: {},
	Failed: {},
	Loaded: { items: Schema.Array(SearchItem) },
})

const emptyMessage = Results.match({
	NotLoaded: () => "Loading…",
	Loading: () => "Loading…",
	Failed: () => "Search failed to load.",
	Loaded: () => "No results found.",
})

const SearchMessage = UiSchema.TaggedEnum({
	Toggled: { open: Schema.Boolean },
	/** The pointer or focus reached the button, so the results are likely needed next. */
	ApproachedButton: {},
	LoadedResults: { results: Results },
	ChangedQuery: { query: Schema.String },
	HighlightedResult: { href: Schema.NullOr(Schema.String) },
	PickedResult: { label: Schema.String },
	FinishedClosing: {},
})

const LoadResults = Command.make("LoadSearchResults", {}, () =>
	Effect.tryPromise(() => import("../utils/search-items")).pipe(
		Effect.match({
			onFailure: () => Results.Failed(),
			onSuccess: ({ getSearchItems }) => Results.Loaded({ items: getSearchItems() }),
		}),
		Effect.map(results => SearchMessage.LoadedResults({ results })),
	),
)

export const SearchDialog = Html.component({
	name: "SearchDialog",
	model: Schema.Struct({
		open: Schema.Boolean,
		query: Schema.String,
		highlighted: Schema.NullOr(Schema.String),
		results: Results,
	}),
	message: SearchMessage,
	restore: false,
}).make({
	init: () => ({ open: false, query: "", highlighted: null, results: Results.NotLoaded() }),
	update: ($, message) => {
		const { results, highlighted } = $.model

		const needsResults =
			Predicate.isTagged(results, "NotLoaded") || Predicate.isTagged(results, "Failed")

		const withResults = (changes: { readonly open?: boolean }) =>
			needsResults
				? $.evolve({ ...changes, results: Results.Loading() }).run(LoadResults.make())
				: $.evolve(changes)

		return SearchMessage.match(message, {
			Toggled: ({ open }) => (open ? withResults({ open }) : $.evolve({ open })),
			ApproachedButton: () => withResults({}),
			LoadedResults: ({ results }) => $.evolve({ results }),
			ChangedQuery: ({ query }) => $.evolve({ query }),
			HighlightedResult: ({ href }) => $.evolve({ highlighted: href }),
			PickedResult: ({ label }) => {
				if (!$.model.open) return $.model
				const items = Predicate.isTagged(results, "Loaded") ? results.items : []
				const named = Arr.filter(items, item => item.label === label)

				// A quest and a relic can share a title. The highlight tells which one was picked.
				return Arr.findFirst(named, ({ value }) => value === highlighted).pipe(
					Option.orElse(() => Arr.head(named)),
					Option.flatMap(({ value }) => AppRoute.parse(value)),
					Option.match({
						onNone: () => $.model,
						onSome: route =>
							$.evolve({ open: false }).run(Router.push(AppRoute, route).pipe(Command.asNoop)),
					}),
				)
			},
			// Each open starts with an empty search.
			FinishedClosing: () => $.evolve({ query: "", highlighted: null }),
		})
	},
	subscriptions: ({ model }) => [
		HtmlSubscription.shortcuts([
			{
				key: "k",
				mod: true,
				whileTyping: true,
				whileModal: model.open,
				message: SearchMessage.Toggled({ open: !model.open }),
			},
		]),
	],
	view: (h, { open, query, results }) =>
		h.div.class("flex w-fit animate-fade-in items-center justify-center").children(
			Dialog(h, {
				props: { open },
				onEmit: {
					RequestedOpen: () => SearchMessage.Toggled({ open: true }),
					RequestedClose: () => SearchMessage.Toggled({ open: false }),
					Settled: ({ open }) => (open ? undefined : SearchMessage.FinishedClosing()),
				},
				view: dialog =>
					h.div.class("contents").children(
						dialog
							.trigger(
								Button(h, {
									variant: "outline",
									size: "sm",
									class: "relative gap-x-2 rounded-sm text-xs text-muted-foreground",
								})
									.on("pointerenter", SearchMessage.ApproachedButton())
									.on("focus", SearchMessage.ApproachedButton()),
							)
							.children(
								Icon(h, Search, "size-5"),
								h.span.class("mr-auto text-sm").children("Search"),
								Shortcut(h, { keys: "Mod+K" }),
							),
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
												"relative flex max-h-105 min-h-0 w-full max-w-xl min-w-0 flex-col rounded-2xl border bg-popover text-popover-foreground shadow-lg/5 outline-none not-dark:bg-clip-padding before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-2xl)-1px)] before:bg-muted/72 before:shadow-[0_1px_--theme(--color-black/6%)] **:data-scroll-area-viewport:data-has-overflow-y:pe-1 dark:before:shadow-[0_-1px_--theme(--color-white/6%)]",
											),
										)
										.children(
											dialog.title(h.h2.class("sr-only")).children("Search"),
											Autocomplete(h, {
												props: {
													open: true,
													inline: true,
													value: query,
													items: Predicate.isTagged(results, "Loaded") ? results.items : [],
													autoHighlight: "always",
													keepHighlight: true,
												},
												onEmit: {
													RequestedOpen: () => undefined,
													// A pick asks to change the text, then to close. With the whole title typed
													// there is nothing to change, so only the close tells of it.
													RequestedClose: ({ reason }) => {
														if (reason === "item-press")
															return SearchMessage.PickedResult({ label: query })

														// The list takes Escape for itself, so the dialog around it doesn't hear it.
														return reason === "escape-key"
															? SearchMessage.Toggled({ open: false })
															: undefined
													},
													Settled: () => undefined,
													Highlighted: ({ value }) =>
														SearchMessage.HighlightedResult({ href: value }),
													Updated: ({ value, reason }) =>
														reason === "item-press"
															? SearchMessage.PickedResult({ label: value })
															: SearchMessage.ChangedQuery({ query: value }),
												},
												view: search =>
													h.div.class("contents").children(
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
																	control: search.input(
																		dialog.initialFocus(
																			h.input.attrs({
																				placeholder: "Search quests, relics, zombies, maps",
																				enterkeyhint: "search",
																				"aria-label": "Search",
																			}),
																		),
																	),
																}),
															),
														),
														// One height for loading, results, and no results, so the footer never moves while typing.
														// On touch the footer is hidden, so the panel takes the dialog's rounded bottom.
														h.div
															.class(
																"relative -mx-px h-81.25 min-h-0 rounded-t-xl border border-b-0 bg-popover bg-clip-padding shadow-xs/5 [clip-path:inset(0_1px)] before:pointer-events-none before:absolute before:inset-0 before:rounded-t-[calc(var(--radius-xl)-1px)] pointer-coarse:-mb-px pointer-coarse:rounded-b-2xl pointer-coarse:[clip-path:inset(0_1px_1px_1px_round_0_0_calc(var(--radius-2xl)-1px)_calc(var(--radius-2xl)-1px))]",
															)
															.children(
																search
																	.empty(
																		h.div.class(
																			"text-center text-base text-muted-foreground not-empty:p-2 not-empty:py-6 sm:text-sm",
																		),
																	)
																	.children(emptyMessage(results)),
																ScrollArea(h, {
																	fade: true,
																	gutter: true,
																	content: search
																		.list(
																			h.div.class(
																				"not-empty:scroll-py-2 not-empty:p-2 in-data-has-overflow-y:pe-3",
																			),
																		)
																		.children(
																			...Arr.flatMap(
																				search.groups,
																				({ key = "", items }, index) => [
																					search
																						.group({
																							element: h.div
																								.key(key)
																								.class("[[role=group]+&]:mt-1.5"),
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
																									.on(
																										"pointerdown",
																										SearchMessage.HighlightedResult({
																											href: value,
																										}),
																									)
																									.children(
																										Option.match(iconOf(value), {
																											onNone: () => null,
																											onSome: icon =>
																												Icon(
																													h,
																													icon,
																													"size-4 shrink-0 text-muted-foreground",
																												),
																										}),
																										label,
																									),
																							),
																						),
																					index < search.groups.length - 1 &&
																						search.separator(
																							h.div
																								.key(`after ${key}`)
																								.class("mx-2 my-2 h-px bg-border"),
																						),
																				],
																			),
																		),
																}),
															),
													),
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
		),
})
