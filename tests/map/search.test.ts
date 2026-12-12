import type { MapConfigLayer } from "@/data/interactive-map"
import { Array as Arr, Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { numberRepeats, placesOf } from "@/map/places"
import { searchEntriesOf, searchFor } from "@/map/search"

const base = { description: "", icon: Option.none() }

const layer: MapConfigLayer = {
	id: "main",
	title: "Main",
	tiles: "terminus/terminus-layer",
	markers: [
		{
			...base,
			id: "ashwood",
			title: "Ashwood",
			category: "general",
			type: "label",
			locations: [{ x: 0.5, y: 0.5 }],
		},
		{
			...base,
			id: "museum",
			title: "Museum",
			category: "general",
			type: "label",
			locations: [{ x: 0.6, y: 0.5, area: "ashwood" }],
		},
		{
			...base,
			id: "ammo-cache",
			title: "Ammo Cache",
			category: "equipment",
			locations: [
				{ x: 0.5, y: 0.4, area: "ashwood" },
				{ x: 0.6, y: 0.4, area: "museum" },
			],
		},
		{
			...base,
			id: "juggernog",
			title: "Juggernog",
			category: "upgrades",
			type: "perk",
			locations: [{ x: 0.6, y: 0.45, area: "museum" }],
		},
	],
}

const entries = searchEntriesOf(placesOf(layer), place => place.filterId)

const find = (query: string) => Arr.map(searchFor(entries, query), entry => entry.label)

describe("map search", () => {
	test("lists each area, its markers, and then the areas inside it", () => {
		expect(find("")).toEqual([
			"Ashwood",
			"Ammo Cache (1 of 2) in Ashwood",
			"Museum",
			"Ammo Cache (2 of 2) in Museum",
			"Juggernog in Museum",
		])
	})

	test("finds a marker by its kind, and by every area around it", () => {
		expect(find("perk")).toEqual(["Juggernog in Museum"])
		expect(find("ashwood AMMO")).toEqual([
			"Ammo Cache (1 of 2) in Ashwood",
			"Ammo Cache (2 of 2) in Museum",
		])
		expect(find("juggernog in museum")).toEqual(["Juggernog in Museum"])
		expect(find("nothing here")).toEqual([])
	})
})

test("numbers the names that repeat", () => {
	expect(numberRepeats(["Door", "Trap", "Door", "Door (Power)", "Door (Power)"])).toEqual([
		"Door (1 of 2)",
		"Trap",
		"Door (2 of 2)",
		"Door (Power, 1 of 2)",
		"Door (Power, 2 of 2)",
	])
})
