import type { MapMarker } from "@/map-configs/markers"
import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Option, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { computeIsIncluded } from "@/map-state/markers"
import {
	mapSearchChanges,
	MapSearchMessage,
	type MapFilters,
	type MapSearchChanges,
} from "@/map-state/search"

const ids = ["a", "b", "c", "d"] as const

const markers = Arr.map(ids, marker)

const idsArb = Arbitrary.schema(Schema.UniqueArray(Schema.Literals(ids)))

const filtersArb = Arbitrary.all({ include: idsArb, exclude: idsArb })

const none: MapFilters = { include: [], exclude: [] }

const visible = ({ include = [], exclude = [] }: MapSearchChanges) =>
	Arr.filter(ids, id => computeIsIncluded(id, include, exclude))

describe("mapSearchChanges", () => {
	it.prop("toggling one id twice restores the list", [filtersArb, idsArb], ([filters, group]) => {
		for (const id of group) {
			const message = MapSearchMessage.ExcludeToggled({ ids: [id] })
			const { exclude = [] } = mapSearchChanges(filters, message)
			const again = mapSearchChanges({ ...filters, exclude }, message)

			expect(new Set(again.exclude)).toEqual(new Set(filters.exclude))
		}
	})

	it.prop("toggles touch only their own list", [filtersArb, idsArb], ([filters, group]) => {
		expect(
			mapSearchChanges(filters, MapSearchMessage.IncludeToggled({ ids: group })),
		).toStrictEqual({ include: expect.any(Array) })
		expect(
			mapSearchChanges(filters, MapSearchMessage.ExcludeToggled({ ids: group })),
		).toStrictEqual({ exclude: expect.any(Array) })
	})

	test("removes the whole group if any of it is listed, or adds all of it", () => {
		const message = MapSearchMessage.ExcludeToggled({ ids: ["a", "b"] })

		expect(mapSearchChanges({ ...none, exclude: ["b", "c"] }, message)).toEqual({ exclude: ["c"] })
		expect(mapSearchChanges({ ...none, exclude: ["c"] }, message)).toEqual({
			exclude: ["c", "a", "b"],
		})
	})

	it.prop("shows and hides every marker", [filtersArb], ([filters]) => {
		const shown = mapSearchChanges(filters, MapSearchMessage.AllShown())
		const hidden = mapSearchChanges(filters, MapSearchMessage.AllHidden({ markers }))

		expect(shown).toStrictEqual({ include: undefined, exclude: undefined })
		expect(visible(shown)).toEqual([...ids])
		expect(visible(hidden)).toEqual([])
	})

	it.prop("converting an include list keeps the same ids visible", [idsArb], ([include]) => {
		const changes = mapSearchChanges(
			{ include, exclude: [] },
			MapSearchMessage.IncludeConverted({ markers }),
		)

		if (include.length === 0) expect(changes).toStrictEqual({})
		else expect(changes.include).toBeUndefined()

		expect(visible(changes)).toEqual(visible({ include, exclude: [] }))
	})

	test("converting drops the exclude list it replaces", () => {
		expect(
			mapSearchChanges(
				{ include: ["a", "b"], exclude: ["a"] },
				MapSearchMessage.IncludeConverted({ markers }),
			),
		).toStrictEqual({ include: undefined, exclude: ["c", "d"] })
	})

	test("selects and clears the layer without touching the filters", () => {
		expect(
			mapSearchChanges(none, MapSearchMessage.LayerSelected({ layerId: "boss" })),
		).toStrictEqual({ layer: "boss" })
		expect(
			mapSearchChanges(none, MapSearchMessage.LayerSelected({ layerId: undefined })),
		).toStrictEqual({ layer: undefined })
	})
})

function marker(id: string): MapMarker {
	return {
		id,
		title: id,
		description: "",
		category: "general",
		icon: Option.none(),
		locations: [],
	}
}
