import type { MapMarker } from "@/map-configs/markers"
import { Array as Arr, Option, Schema, SchemaGetter, String as Str } from "effect"
import { markerFilterId } from "@/map-state/markers"

/**
 * A list of filter ids in the URL, one per repeated param: `?exclude=perk&exclude=trap`.
 * Links shared from the old site wrote the whole list as one JSON array, which still decodes.
 */
export const FilterIds = Schema.optional(
	Schema.Array(Schema.String).pipe(
		Schema.decode({
			decode: SchemaGetter.transform(Arr.flatMap(fromOldLink)),
			encode: SchemaGetter.passthrough(),
		}),
	),
)

const decodeOldLink = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Array(Schema.String)))

function fromOldLink(value: string): ReadonlyArray<string> {
	return Str.startsWith("[")(value)
		? Option.getOrElse(decodeOldLink(value), () => [value])
		: [value]
}

/** The filter params of a map page. Either one may be absent. */
export interface FilterSearch {
	readonly include?: ReadonlyArray<string> | undefined
	readonly exclude?: ReadonlyArray<string> | undefined
}

/** Every filter id a layer has, in the order its markers are listed. */
export const filterIdsOf = (markers: ReadonlyArray<MapMarker>): ReadonlyArray<string> =>
	Arr.dedupe(Arr.map(markers, markerFilterId))

/**
 * The ids the URL hides. With `include`, only those show. `exclude` hides its ids either way.
 * Ids that aren't on the layer are ignored, so a link made on another layer still works.
 */
export const hiddenOf = (search: FilterSearch, all: ReadonlyArray<string>): ReadonlySet<string> => {
	const include = search.include ?? []
	const exclude = search.exclude ?? []

	return new Set(
		Arr.filter(all, id => (include.length > 0 && !include.includes(id)) || exclude.includes(id)),
	)
}

/**
 * The shortest params that hide exactly `hidden`. When fewer ids show than hide, the link lists
 * the ones that show.
 */
export const searchOf = (hidden: ReadonlySet<string>, all: ReadonlyArray<string>) => {
	const shown = Arr.filter(all, id => !hidden.has(id))
	const hiding = Arr.filter(all, id => hidden.has(id))

	if (hiding.length === 0) return { include: undefined, exclude: undefined }

	if (shown.length > 0 && shown.length < hiding.length)
		return { include: shown, exclude: undefined }

	return { include: undefined, exclude: hiding }
}

/** Shows every id in `ids` when any of them is hidden, otherwise hides them all. */
export const toggle = (
	hidden: ReadonlySet<string>,
	ids: ReadonlyArray<string>,
): ReadonlySet<string> => {
	const showing = Arr.some(ids, id => hidden.has(id))
	const next = new Set(hidden)

	for (const id of ids) {
		if (showing) next.delete(id)
		else next.add(id)
	}

	return next
}
