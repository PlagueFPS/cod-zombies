import type { MapConfigLayer } from "@/data/interactive-map"
import type { MapMarker } from "@/map-configs/markers"
import { Array as Arr, Effect, Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { getInteractiveMapConfig, getInteractiveMaps } from "@/data/interactive-map"
import {
	countLocations,
	findMarker,
	hasCategory,
	hasMarker,
	layerMarkers,
	markerFilterId,
	markerIconSize,
	selectedLayer,
	uniqueMarkerIds,
} from "@/map-state/markers"
import { slugify } from "@/utils/shared-functions"

function marker(id: string, options: Partial<MapMarker> = {}): MapMarker {
	return {
		id,
		title: id,
		description: "",
		category: "general",
		icon: Option.none(),
		locations: [{ x: 0, y: 0 }],
		...options,
	}
}

const juggernog = marker("juggernog", {
	type: "perk",
	category: "upgrades",
	locations: [
		{ x: 0, y: 0 },
		{ x: 1, y: 1 },
	],
})

const speedCola = marker("speed-cola", { type: "perk", category: "upgrades" })

const spawn = marker("spawn")

const markers = [juggernog, speedCola, spawn]

const layers: MapConfigLayer[] = [
	{
		id: "main",
		title: "Main",
		image: "/layers/reckoning/t1-project-janus-reception.webp",
		markers,
	},
	{
		id: "boss",
		title: "Boss",
		image: "/layers/reckoning/t1-project-janus-reception.webp",
		markers: [spawn],
	},
]

describe("marker lookups", () => {
	test("filters by type before id and lists each id once", () => {
		expect(markerFilterId(juggernog)).toBe("perk")
		expect(markerFilterId(spawn)).toBe("spawn")
		expect(uniqueMarkerIds(markers)).toEqual(["perk", "spawn"])
	})

	test("matches a key against the type or the id", () => {
		expect(findMarker(markers, "perk")).toEqual(Option.some(juggernog))
		expect(findMarker(markers, "speed-cola")).toEqual(Option.some(speedCola))
		expect(hasMarker(markers, "spawn")).toBe(true)
		expect(hasMarker(markers, "trap")).toBe(false)
		expect(countLocations(markers, "perk")).toBe(3)
		expect(countLocations(markers, "trap")).toBe(0)
	})

	test("knows which categories a layer has", () => {
		expect(hasCategory(markers, "upgrades")).toBe(true)
		expect(hasCategory(markers, "intel")).toBe(false)
	})
})

describe("layer selection", () => {
	test.each([undefined, ""])("uses the first layer for %j", layerId => {
		expect(selectedLayer(layers, layerId)).toEqual(Arr.head(layers))
		expect(layerMarkers(layers, layerId)).toBe(markers)
	})

	test("selects a layer by id", () => {
		expect(selectedLayer(layers, "boss").valueOrUndefined?.id).toBe("boss")
		expect(layerMarkers(layers, "boss")).toEqual([spawn])
	})

	test("shows the first layer but lists no markers for an unknown id", () => {
		expect(selectedLayer(layers, "unknown")).toEqual(Arr.head(layers))
		expect(layerMarkers(layers, "unknown")).toEqual([])
	})

	test("handles a map without layers", () => {
		expect(selectedLayer([], "boss")).toEqual(Option.none())
		expect(layerMarkers([], undefined)).toEqual([])
	})

	test("every layer can be selected by its slugified title", async () => {
		for (const map of getInteractiveMaps()) {
			const config = await Effect.runPromise(getInteractiveMapConfig(map.id))

			for (const layer of config.layers) {
				expect(slugify(layer.title), `${map.id} ${layer.title}`).toBe(layer.id)
			}
		}
	})
})

describe("markerIconSize", () => {
	test.each([
		[{ id: "juggernog", type: "perk" as const }, 24],
		[{ id: "der-wunderfizz", type: "perk" as const }, 32],
		[{ id: "void-claw-pedestal" }, 56],
		[{ id: "shovel" }, 48],
		[{ id: "aether-plant-spray" }, 48],
		[{ id: "aether-crystal" }, 40],
		[{ id: "spawn" }, 32],
	])("scales %j from 32 to %i", (target, size) => {
		expect(markerIconSize(target, 32)).toBe(size)
	})

	test("rounds down", () => {
		expect(markerIconSize({ id: "juggernog", type: "perk" }, 18)).toBe(13)
	})
})
