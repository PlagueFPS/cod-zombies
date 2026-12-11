import type { MapMarker } from "@/map-configs/markers"
import { Effect, Option, Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	getInteractiveMapByKey,
	getInteractiveMapConfig,
	getInteractiveMaps,
	summarizeMapConfig,
	type MapConfig,
} from "@/data/interactive-map"
import { getMapByKey } from "@/data/maps"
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
