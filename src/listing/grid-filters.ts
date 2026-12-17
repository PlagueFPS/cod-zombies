import { cn } from "cn"
import { Array as Arr, Predicate, Record as Rec, Schema, String as Str, Struct } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Combobox } from "effect/ui/kit"
import { Check, X } from "lucide"
import { Icon } from "@/components/icons/icon"
import { Button } from "@/components/ui/button"
import { menuPopupClass } from "@/components/ui/menu"

export const FilterOption = Schema.Struct({ value: Schema.String, label: Schema.String })

export type FilterOption = typeof FilterOption.Type

export const FilterGroup = Schema.Struct({
	param: Schema.String,
	label: Schema.String,
	options: Schema.Array(FilterOption),
})

export type FilterGroup = typeof FilterGroup.Type

/** The picked values of each search param. */
export const Selection = Schema.Record(Schema.String, Schema.Array(Schema.String))

export type Selection = typeof Selection.Type

/** Two params can share a value, so an item is named by both. */
const itemValue = (param: string, value: string) => `${param}:${value}`

const GridFiltersMessage = UiSchema.TaggedEnum({
	Toggled: { open: Schema.Boolean },
	Typed: { text: Schema.String },
	Picked: { values: Schema.Array(Schema.String) },
})

const GridFiltersEvent = UiSchema.TaggedEnum({ Changed: { selection: Selection } })

/** A box to pick filters in, where each picked filter is a chip. */
export const GridFilters = Html.component({
	name: "GridFilters",
	props: Schema.Struct({
		groups: Schema.Array(FilterGroup),
		selection: Selection,
		placeholder: Schema.String,
	}),
	model: Schema.Struct({ open: Schema.Boolean, text: Schema.String }),
	message: GridFiltersMessage,
	events: GridFiltersEvent,
	restore: false,
}).make({
	init: () => ({ open: false, text: "" }),
	update: {
		Toggled: ($, { open }) => $.evolve({ open }),
		Typed: ($, { text }) => $.evolve({ text }),
		Picked: ($, { values }) =>
			$.emit(
				GridFiltersEvent.Changed({
					selection: Rec.fromEntries(
						Arr.map($.props.groups, ({ param, options }) => [
							param,
							Arr.map(
								Arr.filter(options, ({ value }) => Arr.contains(values, itemValue(param, value))),
								Struct.get("value"),
							),
						]),
					),
				}),
			),
	},
	view: (h, { open, text }) => {
		const { groups, selection, placeholder } = h.props

		const items = Arr.flatMap(groups, ({ param, label, options }) =>
			Arr.map(options, option => ({
				value: itemValue(param, option.value),
				label: option.label,
				group: label,
			})),
		)

		const picked = Arr.filter(items, ({ value }) => {
			const [param, ...rest] = Str.split(value, ":")

			return selection[param]?.includes(Arr.join(rest, ":")) ?? false
		})

		return Combobox(h, {
			props: {
				open,
				inputValue: text,
				items,
				value: Arr.map(picked, Struct.get("value")),
				multiple: true,
				autoHighlight: true,
				align: "start",
				sideOffset: 6,
			},
			onEmit: {
				RequestedOpen: () => GridFiltersMessage.Toggled({ open: true }),
				RequestedClose: () => GridFiltersMessage.Toggled({ open: false }),
				RequestedInputValue: ({ inputValue }) => GridFiltersMessage.Typed({ text: inputValue }),
				Picked: ({ value }) =>
					GridFiltersMessage.Picked({
						values: Predicate.isString(value) ? [value] : (value ?? []),
					}),
				Highlighted: () => undefined,
				Settled: () => undefined,
			},
			view: combobox =>
				h.div.class(cn("contents")).children(
					combobox.inputGroup(h.div.class(cn("w-full max-w-xs"))).children(
						combobox
							.chips(
								h.div.class(
									cn(
										"flex min-h-8 flex-wrap items-center gap-1 rounded-lg border border-input bg-transparent bg-clip-padding px-2.5 py-1 text-sm transition-colors focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 has-data-chip:px-1 dark:bg-input/30",
									),
								),
							)
							.children(
								...Arr.map(picked, ({ value, label }) =>
									combobox
										.chip({
											element: h.div
												.class(
													cn(
														"flex h-[calc(--spacing(5.25))] w-fit items-center justify-center gap-1 rounded-sm bg-muted pl-1.5 text-xs font-medium whitespace-nowrap text-foreground",
													),
												)
												.attrs({ "aria-label": label, "data-chip": "" }),
											value,
										})
										.children(
											label,
											combobox
												.chipRemove({
													element: Button(h, {
														variant: "ghost",
														size: "icon-xs",
														class: cn("-ml-1 opacity-50 hover:opacity-100"),
													}).attr("aria-label", `Remove ${label}`),
													value,
												})
												.children(Icon(h, X, cn("pointer-events-none"))),
										),
								),
								combobox.input(
									h.input
										.class(cn("min-w-16 flex-1 text-foreground outline-none"))
										.attrs({ placeholder: `Filter: ${placeholder}` }),
								),
							),
					),
					combobox.positioner(h.div.class(cn("isolate z-50 popup-layer"))).children(
						combobox
							.popup(
								h.div.class(
									cn(
										`${menuPopupClass} relative max-h-72 w-(--anchor-width) max-w-(--available-width) overflow-hidden`,
									),
								),
							)
							.children(
								combobox
									.empty(
										h.div.class(
											cn(
												"flex w-full justify-center text-center text-sm text-muted-foreground not-empty:py-2",
											),
										),
									)
									.children("No filters found."),
								combobox
									.list(
										h.div.class(
											cn(
												"no-scrollbar max-h-[min(calc(--spacing(72)---spacing(9)),calc(var(--available-height)---spacing(9)))] scroll-py-1 overflow-y-auto overscroll-contain p-1 data-empty:p-0",
											),
										),
									)
									.children(
										...Arr.map(combobox.groups, ({ key = "", items }, index) =>
											combobox.group({ element: h.div.key(key), group: key }).children(
												combobox
													.groupLabel({
														element: h.div.class(cn("px-2 py-1.5 text-xs text-muted-foreground")),
														group: key,
													})
													.children(`${key} Filters`),
												...Arr.map(items, ({ value, label }) =>
													combobox
														.item({
															element: h.div.class(
																cn(
																	"relative flex w-full cursor-default items-center gap-2 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground",
																),
															),
															value,
														})
														.children(
															label,
															combobox
																.itemIndicator({
																	element: h.span.class(
																		cn(
																			"pointer-events-none absolute right-2 flex size-4 items-center justify-center",
																		),
																	),
																	value,
																})
																?.children(Icon(h, Check, cn("size-4"))),
														),
												),
												index < combobox.groups.length - 1 &&
													combobox.separator(h.div.class(cn("-mx-1 my-1 h-px bg-border"))),
											),
										),
									),
							),
					),
				),
		})
	},
})
