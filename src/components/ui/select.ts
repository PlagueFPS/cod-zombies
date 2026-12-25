import type { Styled } from "@/types/ui"
import type { Slot } from "@/types/ui"
import { cn } from "cn"
import { Array as Arr, Predicate, Schema, Struct } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Select as SelectPrimitive, SelectEvents, SelectProps } from "effect/ui/kit"
import { Check, ChevronDown } from "lucide"
import { Icon } from "@/components/icons/icon"

const PickedValue = UiSchema.TaggedEnum({ Picked: { value: Schema.String } })

/** The kit's select, which remembers for itself whether it is open. */
const SelfOpeningSelect = Html.component({
	name: "Select",
	props: Schema.Struct(Struct.omit(SelectProps.fields, ["open"])),
	model: Schema.Struct({ open: Schema.Boolean }),
	message: SelectEvents,
	events: PickedValue,
	restore: false,
}).make({
	init: () => ({ open: false }),
	update: {
		RequestedOpen: $ => $.evolve({ open: true }),
		RequestedClose: $ => $.evolve({ open: false }),
		Picked: ($, { value }) =>
			Predicate.isString(value) && value !== "" ? $.emit(PickedValue.Picked({ value })) : $.model,
		Settled: $ => $.model,
	},
	parts: (p, { open }) =>
		p.child(SelectPrimitive, {
			props: { ...p.props, open },
			onEmit: event => event,
			parts: select => select,
		}),
})

export interface SelectOption<M> {
	readonly value: string
	readonly label: string
	/** What follows the label in the list, such as a tag. */
	readonly note?: Slot<M>
}

export interface SelectOptions<M> extends Styled {
	/** The button's id, for its label's `for`. */
	readonly id: string
	/** Names the button when no label on the page does. */
	readonly label?: string
	/** The picked option, or an empty string while there is none. */
	readonly value: string
	/** An option that is a string is its own label. */
	readonly options: ReadonlyArray<string | SelectOption<M>>
	/** A small title above the list. */
	readonly heading?: string
	readonly placeholder: string
	/** Options reach the list's edges. */
	readonly flush?: boolean
	/** Opens the list under the button. It opens over it otherwise, with the picked option in place. */
	readonly below?: boolean
	readonly onPick: (value: string) => M
}

/** A button that shows the picked option and opens the list of them. `class` styles the button. */
export const Select = <M>(
	h: Html.H<M>,
	{
		id,
		value,
		label,
		options,
		heading,
		placeholder,
		flush = false,
		below = false,
		onPick,
		class: className,
	}: SelectOptions<M>,
) => {
	const items = Arr.map(options, option =>
		Predicate.isString(option) ? { value: option, label: option, note: null } : option,
	)

	return SelfOpeningSelect(h, {
		key: id,
		props: {
			id,
			value,
			placeholder,
			items: Arr.map(items, ({ value, label }) => ({ value, label })),
			side: "bottom",
			sideOffset: 4,
			align: "center",
			alignItemWithTrigger: !below,
		},
		onEmit: { Picked: ({ value }) => onPick(value) },
		view: select =>
			h.div.class(cn("contents")).children(
				select
					.trigger(
						h.button.class(
							cn(
								"flex h-8 w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
								className,
							),
						),
					)
					.attrs({ "data-slot": "select-trigger", "aria-label": label })
					.children(
						select
							.value(h.span.class(cn("line-clamp-1 flex flex-1 items-center gap-1.5 text-left")))
							.attr("data-slot", "select-value"),
						Icon(h, ChevronDown, cn("pointer-events-none size-4 shrink-0 text-muted-foreground")),
					),
				select.positioner(h.div.class(cn("isolate z-50 popup-layer"))).children(
					select
						.popup(
							h.div.class(
								cn(
									"relative isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-none",
								),
							),
						)
						.attr("data-slot", "select-content")
						.children(
							h.div.class(cn(!flush && "scroll-my-1 p-1")).children(
								heading !== undefined &&
									h.div.class(cn("px-1.5 py-1 text-xs text-muted-foreground")).children(heading),
								...Arr.map(items, ({ value, label, note }) =>
									select
										.item({
											element: h.div.class(
												cn(
													"relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground",
												),
											),
											value,
										})
										.attr("data-slot", "select-item")
										.children(
											select
												.itemText(h.div.class(cn("flex flex-1 shrink-0 gap-2 whitespace-nowrap")))
												.children(label, note),
											select
												.itemIndicator({
													element: h.span.class(
														cn(
															"pointer-events-none absolute right-2 flex size-4 items-center justify-center",
														),
													),
													value,
												})
												?.children(Icon(h, Check, cn("pointer-events-none size-4 shrink-0"))),
										),
								),
							),
						),
				),
			),
	})
}
