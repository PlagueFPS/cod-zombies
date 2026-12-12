import { Array as Arr } from "effect"

/**
 * The marker filters a map's address holds, as lists of filter ids. With `include`, only those ids
 * show. `exclude` hides its ids either way. Ids the layer doesn't have are kept, so the filters
 * hold across layers.
 */
export interface MapFilters {
	readonly include: ReadonlyArray<string>
	readonly exclude: ReadonlyArray<string>
}

export const isShown = ({ include, exclude }: MapFilters, id: string): boolean =>
	(include.length === 0 || include.includes(id)) && !exclude.includes(id)

export const showAll: MapFilters = { include: [], exclude: [] }

/** Hides every id of a layer. */
export const hideAll = (ids: ReadonlyArray<string>): MapFilters => ({ include: [], exclude: ids })

/** Shows a hidden id, or hides a shown one. `ids` are the layer's. */
export const toggle = (filters: MapFilters, ids: ReadonlyArray<string>, id: string): MapFilters => {
	// The same markers as an exclude list, which other layers can share.
	const exclude =
		filters.include.length === 0
			? filters.exclude
			: Arr.filter(ids, other => !isShown(filters, other))

	return {
		include: [],
		exclude: exclude.includes(id) ? Arr.filter(exclude, other => other !== id) : [...exclude, id],
	}
}

/**
 * The shortest filters that show the same markers of a layer, for a link to share. When fewer ids
 * show than hide, the link lists the ones that show.
 */
export const shareable = (filters: MapFilters, ids: ReadonlyArray<string>): MapFilters => {
	const shown = Arr.filter(ids, id => isShown(filters, id))
	const hidden = Arr.filter(ids, id => !isShown(filters, id))

	return shown.length > 0 && shown.length < hidden.length
		? { include: shown, exclude: [] }
		: hideAll(hidden)
}
