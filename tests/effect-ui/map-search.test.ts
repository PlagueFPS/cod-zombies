import { Array as Arr, Option, String as Str } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { MapId, allLayers, layerOf, loadMap } from "../../effect-ui/src/map/maps"
import { filtersOf, isLabel, placesOf } from "../../effect-ui/src/map/places"
import { searchEntriesOf, searchFor } from "../../effect-ui/src/map/search"

// Pages load their map's markers first. Tests read them directly.
await Promise.all(Arr.map(MapId.literals, loadMap))

const entriesFor = (mapId: MapId) => {
	const layer = layerOf({ mapId, layerId: allLayers(mapId)[0]!.layerId })
	const places = placesOf(layer)

	const kinds = new Map(
		Arr.flatMap(filtersOf(layer), ({ filters }) => Arr.map(filters, f => [f.id, f.title])),
	)

	return { places, entries: searchEntriesOf(places, place => kinds.get(place.filterId) ?? "") }
}

const labels = (entries: ReadonlyArray<{ readonly label: string }>) =>
	Arr.map(entries, entry => entry.label)

describe("search", () => {
	test.each(MapId.literals)(
		"on %s each marker is listed once, after its area, and each area once",
		mapId => {
			const { places, entries } = entriesFor(mapId)
			const markers = Arr.filter(places, place => !isLabel(place))
			const areas = new Set(Arr.map(Arr.filter(places, isLabel), place => place.marker.id))

			expect(Arr.filter(entries, e => e.kind === "marker").length).toBe(markers.length)
			expect(Arr.filter(entries, e => e.kind === "area").length).toBe(areas.size)
			expect(new Set(labels(entries)).size).toBe(entries.length)

			// Each marker's label names the area listed last before it.
			const outOfPlace = Arr.filter(entries, (entry, index) => {
				const area = Arr.findLast(Arr.take(entries, index), e => e.kind === "area")

				return (
					entry.kind === "marker" &&
					(Option.isNone(area) || !Str.endsWith(` in ${area.value.label}`)(entry.label))
				)
			})

			expect(outOfPlace).toEqual([])
		},
	)

	test("a marker and its area match in any order, with or without 'in'", () => {
		const { entries } = entriesFor("ashes-of-the-damned")
		const expected = labels(searchFor(entries, "ammo cache in reba's diner"))

		expect(expected.length).toBeGreaterThan(0)
		expect(labels(searchFor(entries, "Reba's Diner ammo cache"))).toEqual(expected)
		expect(Arr.every(expected, label => /^Ammo Cache.* in Reba's Diner$/.test(label))).toBe(true)
	})

	test("an area's name finds the area first, then its markers", () => {
		const { entries } = entriesFor("ashes-of-the-damned")
		const [first, ...rest] = searchFor(entries, "cellar")

		expect(first).toMatchObject({ kind: "area", label: "Cellar" })
		expect(rest.length).toBeGreaterThan(0)
	})

	test("a kind of marker finds every marker of that kind", () => {
		const { places, entries } = entriesFor("terminus")
		const perks = Arr.filter(places, place => place.marker.type === "perk")
		const found = searchFor(entries, "perk")

		expect(perks.length).toBeGreaterThan(0)
		expect(Arr.filter(perks, perk => !Arr.some(found, entry => entry.value === perk.key))).toEqual(
			[],
		)
	})

	test("a town's name finds what's in its buildings", () => {
		const { entries } = entriesFor("ashes-of-the-damned")

		expect(labels(searchFor(entries, "ashwood ammo"))).toEqual([
			"Ammo Cache (8 of 13) in Judgement Square",
			"Ammo Cache (6 of 13) in Ashwood Bridge",
			"Ammo Cache (7 of 13) in The Ruby Rabbit",
		])
	})

	test.each(MapId.literals)("on %s each area sits in an area that exists, or none", mapId => {
		const { places } = entriesFor(mapId)
		const labelIds = new Set(Arr.map(Arr.filter(places, isLabel), place => place.marker.id))

		const lost = Arr.filter(
			places,
			place => isLabel(place) && place.area !== undefined && !labelIds.has(place.area),
		)

		expect(Arr.map(lost, place => place.marker.id)).toEqual([])
	})

	test("an empty query keeps every entry", () => {
		const { entries } = entriesFor("reckoning")

		expect(searchFor(entries, "  ")).toEqual(entries)
	})
})
