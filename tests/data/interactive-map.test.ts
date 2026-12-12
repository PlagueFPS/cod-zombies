import type { MapMarker } from "@/map-configs/markers"
import { existsSync } from "node:fs"
import { Effect, Option, Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	findInteractiveMapLayer,
	getInteractiveMapByKey,
	getInteractiveMapConfig,
	getInteractiveMaps,
	summarizeMapConfig,
	type MapConfig,
} from "@/data/interactive-map"
import { getMapByKey } from "@/data/maps"
import { iconOf, placesOf } from "@/map/places"
import { placeholderUrl, tileSetOf, tilesIn, tileUrl } from "@/map/tiles"
import { assertSortedDescByDate } from "@/tests/helpers"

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

describe("getInteractiveMapByKey", () => {
	test("returns None when the interactive map does not exist", () => {
		const m = getInteractiveMapByKey("invalid-interactive-map")
		expect(Option.isNone(m)).toBe(true)
	})

	test("returns Some when the interactive map exists", () => {
		const m = getInteractiveMapByKey("paradox-junction").pipe(Option.getOrThrow)
		expect(m.id).toBe("paradox-junction")
	})
})

describe("getInteractiveMapConfig", () => {
	test("resolves for every registered map that is not Coming Soon", async () => {
		for (const m of getInteractiveMaps()) {
			if (m.state.valueOrUndefined === "Coming Soon") continue
			const config = await Effect.runPromise(getInteractiveMapConfig(m.id))
			expect(Arr.isArray(config.layers)).toBe(true)
		}
	})
})

describe("findInteractiveMapLayer", () => {
	test.each([
		["terminus", undefined, "Found"],
		["totenreich", "boss-fight-arena", "Found"],
		["totenreich", "eidskallen", "Found"],
		["terminus", "nope", "Missing"],
		["nope", undefined, "Missing"],
	])("%s with layer %s is %s", async (mapId, layerId, tag) => {
		expect((await findInteractiveMapLayer({ mapId, layerId }))._tag).toBe(tag)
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
					expect({ key, onMap: x >= 0 && x <= 1 && y >= 0 && y <= 1 }).toEqual({ key, onMap: true })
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
