import type { MapMarker } from "@/data/map-configs/markers"
import { existsSync } from "node:fs"
import { Effect, Option, Array as Arr, Number as Num } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	findInteractiveMapLayer,
	getInteractiveMapConfig,
	getInteractiveMaps,
	summarizeMapConfig,
	type MapConfig,
} from "@/data/interactive-map"
import { getMapByKey } from "@/data/maps"
import { iconOf, placesOf } from "@/map/places"
import { placeholderUrl, tileSetOf, tilesIn, tileUrl } from "@/map/tiles"
import { assertSortedDescByDate } from "@/tests/helpers"

const isOnMap = Num.between({ minimum: 0, maximum: 1 })

describe("getInteractiveMaps", () => {
	test("sorted by release date descending", () => {
		const dates = Arr.map(
			getInteractiveMaps(),
			m => getMapByKey(m.id).pipe(Option.getOrThrow).releaseDate,
		)

		expect(dates.length).toBeGreaterThan(1)
		assertSortedDescByDate(dates)
	})
})

describe("findInteractiveMapLayer", () => {
	test.each([
		["terminus", undefined, "Found"],
		["totenreich", "boss-fight-arena", "Found"],
		["totenreich", "eidskallen", "Found"],
		["terminus", "nope", "Missing"],
	] as const)("%s with layer %s is %s", async (mapId, layerId, tag) => {
		const config = await Effect.runPromise(getInteractiveMapConfig(mapId))

		expect(findInteractiveMapLayer(config, { mapId, layerId })._tag).toBe(tag)
	})
})

describe("map files", () => {
	test("every icon and tile is in public, and every marker is on its map", async () => {
		for (const { id } of getInteractiveMaps()) {
			const { layers } = await Effect.runPromise(getInteractiveMapConfig(id))

			for (const layer of layers) {
				const set = tileSetOf(layer.tiles)
				const levels = Arr.range(0, set.maxLevel)

				const files = [
					...Arr.map(
						Arr.filter(layer.markers, marker => marker.type !== "label"),
						iconOf,
					),
					placeholderUrl(layer.tiles, set.version),
					...Arr.flatMap(levels, level =>
						Arr.map(tilesIn(set, level), tile => tileUrl(layer.tiles, set.version, tile)),
					),
				]

				const missing = Arr.filter(Arr.dedupe(files), file => !existsSync(`public${file}`))
				const places = placesOf(layer)

				expect({ layer: `${id} ${layer.id}`, missing }).toEqual({
					layer: `${id} ${layer.id}`,
					missing: [],
				})
				expect(new Set(Arr.map(places, place => place.key)).size).toBe(places.length)

				for (const { key, x, y } of places) {
					expect({ key, onMap: isOnMap(x) && isOnMap(y) }).toEqual({ key, onMap: true })
				}
			}
		}
	})
})

const marker = (
	category: MapMarker["category"],
	locations: number,
	type?: MapMarker["type"],
): MapMarker => {
	const built: MapMarker = {
		id: `${category}-${type ?? "pin"}-${locations}`,
		title: category,
		description: "",
		category,
		icon: Option.none(),
		locations: Arr.makeBy(locations, i => ({ x: i, y: i })),
	}

	if (type !== undefined) built.type = type

	return built
}

describe("summarizeMapConfig", () => {
	/** Totenreich's two real layers, with markers swapped for known ones. */
	const loadConfig = async (): Promise<MapConfig> => {
		const [main, lower] = (await Effect.runPromise(getInteractiveMapConfig("totenreich"))).layers

		if (main === undefined || lower === undefined) throw new Error("Totenreich needs two layers")

		return {
			layers: [
				{
					...main,
					markers: [marker("intel", 2), marker("equipment", 5), marker("general", 9, "label")],
				},
				{ ...lower, markers: [marker("upgrades", 2), marker("equipment", 1)] },
			],
		}
	}

	test("counts layers and marker locations without area labels", async () => {
		const summary = summarizeMapConfig(await loadConfig())

		expect(summary.layers).toBe(2)
		expect(summary.markers).toBe(10)
	})

	test("lists categories largest first, ties in sidebar order, empty ones left out", async () => {
		expect(summarizeMapConfig(await loadConfig()).categories).toEqual([
			{ category: "equipment", count: 6 },
			{ category: "upgrades", count: 2 },
			{ category: "intel", count: 2 },
		])
	})

	test("every released map has a config with markers", async () => {
		const released = Arr.filter(getInteractiveMaps(), m => !Option.contains(m.state, "Coming Soon"))

		for (const map of released) {
			const summary = summarizeMapConfig(await Effect.runPromise(getInteractiveMapConfig(map.id)))

			expect({ map: map.id, hasMarkers: summary.markers > 0 }).toEqual({
				map: map.id,
				hasMarkers: true,
			})
		}
	})
})
