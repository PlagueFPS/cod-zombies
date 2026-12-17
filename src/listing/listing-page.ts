import type { CardLoading } from "@/types/preview-card"
import type { Drawn } from "@/types/ui"
import { cn } from "cn"
import { Array as Arr, Schema } from "effect"
import { Command, Router, UiSchema } from "effect/ui"
import { Html, HtmlKeyboard, HtmlSubscription } from "effect/ui/html"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { Select } from "@/components/ui/select"
import { EmptyGrid, type GridKind } from "@/listing/empty-grid"
import { applyFilters, applySort, paginate } from "@/listing/filter-helpers"
import { type FilterOption, GridFilters, Selection } from "@/listing/grid-filters"
import { GridPagination } from "@/listing/grid-pagination"
import { GridSection, GridSectionHeader } from "@/listing/grid-section"
import { AppRoute } from "@/routes"
import { pageHead } from "@/seo"

/** One search param of a listing, such as `game` in `/relics?game=bo7`. */
export interface ListingFilter<T> {
	readonly param: string
	readonly label: string
	readonly options: ReadonlyArray<FilterOption>
	readonly match: (item: T, value: string, selection: Selection) => boolean
}

export interface ListingSort<T> {
	readonly key: string
	readonly label: string
	readonly compare: (a: T, b: T) => number
}

const ListingSearch = Schema.Struct({
	page: Schema.Finite,
	sort: Schema.optional(Schema.String),
	selection: Selection,
})

export type ListingSearch = typeof ListingSearch.Type

interface ListingOptions<T> {
	readonly name: string
	readonly title: string
	readonly description: string
	readonly image: string
	/** Set when the last breadcrumb reads differently from the title. */
	readonly crumb?: string
	readonly heading?: string
	readonly intro: string
	readonly kind: GridKind
	readonly filterPlaceholder: string
	readonly toRoute: (search: ListingSearch) => AppRoute
	readonly items: ReadonlyArray<T>
	readonly filters: ReadonlyArray<ListingFilter<T>>
	/** The first one is the default. Left out for a listing in a fixed order. */
	readonly sorts?: ReadonlyArray<ListingSort<T>>
	/** Left out for a listing that fits on one page. */
	readonly pageSize?: number
	readonly columns?: 3 | 4
	readonly card: <M>(
		h: Html.H<M>,
		item: T,
		options: CardLoading & { readonly selection: Selection },
	) => Drawn<M>
}

const ListingMessage = UiSchema.TaggedEnum({
	ChangedFilters: { selection: Selection },
	ChangedSort: { sort: Schema.String },
	PressedArrow: { to: Schema.Literals(["previous", "next"]) },
})

const pageKeys = HtmlKeyboard.shortcuts([
	{ key: "ArrowLeft", message: ListingMessage.PressedArrow({ to: "previous" }) },
	{ key: "ArrowRight", message: ListingMessage.PressedArrow({ to: "next" }) },
])

/** Whether focus is in something the arrow keys already move through, such as the open sort menu. */
const isInArrowWidget = () =>
	document.activeElement?.closest(
		'[role="menu"], [role="listbox"], [role="combobox"], [role="slider"], [role="tablist"]',
	) != null

/** A page of cards to filter, sort and page through. The address holds all of its state. */
export const makeListingPage = <T>({
	name,
	title,
	description,
	image,
	crumb = title,
	heading = title,
	intro,
	kind,
	filterPlaceholder,
	toRoute,
	items,
	filters,
	sorts = [],
	pageSize = items.length,
	columns = 4,
	card,
}: ListingOptions<T>) => {
	const path = AppRoute.print(toRoute({ page: 1, selection: {} }))
	const defaultSort = sorts[0]?.key ?? ""

	const shownFor = ({ page, sort, selection }: ListingSearch) => {
		const matching = applyFilters(
			items,
			Arr.map(filters, ({ param, match }) => ({
				values: selection[param],
				match: (item: T, value: string) => match(item, value, selection),
			})),
		)

		return paginate(applySort(matching, sort, sorts, defaultSort), page, pageSize)
	}

	return Html.component({
		name,
		props: ListingSearch,
		model: Schema.Null,
		message: ListingMessage,
	}).make({
		init: () => null,
		update: {
			ChangedFilters: ($, { selection }) =>
				$.run(
					Router.replace(AppRoute, toRoute({ ...$.props, page: 1, selection })).pipe(
						Command.asNoop,
					),
				),
			ChangedSort: ($, { sort }) =>
				$.run(Router.replace(AppRoute, toRoute({ ...$.props, sort })).pipe(Command.asNoop)),
			PressedArrow: ($, { to }) => {
				const { page } = shownFor($.props)

				return $.run(
					Router.push(
						AppRoute,
						toRoute({ ...$.props, page: to === "previous" ? page - 1 : page + 1 }),
					).pipe(Command.asNoop),
				)
			},
		},
		subscriptions: ({ props }) => {
			const { page, totalPages } = shownFor(props)

			return [
				HtmlSubscription.onDocument(
					"keydown",
					event => {
						const pressed = isInArrowWidget() ? undefined : pageKeys(event)

						if (pressed === undefined) return undefined

						return page === (pressed.to === "previous" ? 1 : totalPages) ? undefined : pressed
					},
					{ preventDefault: true },
				),
			]
		},
		head: () => pageHead({ title, description, path, image }),
		view: h => {
			const { sort, selection } = h.props
			const shown = shownFor(h.props)
			const address = AppRoute.print(toRoute(h.props))

			return h.div.class(cn("flex w-full flex-col items-center justify-center")).children(
				h.div.class(cn("container flex flex-col items-center justify-center gap-6")).children(
					Breadcrumbs(h, { links: [{ title: crumb, href: path }] }),
					GridSection(h, { class: cn(sorts.length === 0 ? "mb-10" : undefined) }).children(
						GridSectionHeader(h, { title: heading }),
						h.p.class(cn("-mt-6 mb-2 text-muted-foreground sm:text-lg")).children(intro),
						h.div
							.class(cn("flex w-full flex-col items-center justify-between gap-2 md:flex-row"))
							.children(
								GridFilters(h, {
									props: {
										groups: Arr.map(filters, ({ param, label, options }) => ({
											param,
											label,
											options,
										})),
										selection,
										placeholder: filterPlaceholder,
									},
									onEmit: {
										Changed: ({ selection }) => ListingMessage.ChangedFilters({ selection }),
									},
								}),
								sorts.length > 0 &&
									Select(h, {
										id: "sort",
										label: "Sort by",
										placeholder: "Sort by",
										options: Arr.map(sorts, ({ key, label }) => ({ value: key, label })),
										value: Arr.some(sorts, ({ key }) => key === sort) ? (sort ?? "") : defaultSort,
										flush: true,
										onPick: sort => ListingMessage.ChangedSort({ sort }),
										class: cn("w-full sm:w-72"),
									}),
							),
						h.div
							.class(
								cn("grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3", {
									"xl:grid-cols-4": columns === 4,
								}),
							)
							.children(
								...(shown.items.length > 0
									? Arr.map(shown.items, (item, index) =>
											card(h, item, {
												selection,
												loading: index < columns ? "eager" : "lazy",
											}),
										)
									: [
											EmptyGrid(h, {
												kind,
												clearHref: address === path ? undefined : path,
											}),
										]),
							),
						shown.totalCount > 0 &&
							shown.pageSize < items.length &&
							GridPagination(h, {
								page: shown.page,
								totalPages: shown.totalPages,
								href: page => AppRoute.print(toRoute({ ...h.props, page })),
							}),
					),
				),
			)
		},
	})
}
