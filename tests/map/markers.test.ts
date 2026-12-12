import type { MapConfigLayer } from "@/data/interactive-map"
import type { MapMarker } from "@/map-configs/markers"
import { Array as Arr, Effect, Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { getInteractiveMapConfig, getInteractiveMaps } from "@/data/interactive-map"
import { findLayer, markerFilterId, markerIconSize, uniqueMarkerIds } from "@/map/markers"
import { slugify } from "@/utils/shared-functions"

const marker = (id: string, type?: MapMarker["type"]): MapMarker => ({
	id,
	title: id,
	description: "",
	...(type !== undefined && { type }),
	category: "general",
	icon: Option.none(),
	locations: [{ x: 0, y: 0 }],
})

const layers: ReadonlyArray<MapConfigLayer> = [
	{
		id: "main",
		formerIds: ["eidskallen"],
		title: "Main",
		tiles: "terminus/terminus-layer",
		markers: [],
	},
	{ id: "boss", title: "Boss", tiles: "terminus/terminus-layer", markers: [] },
]

const found = (layerId: string | undefined) => findLayer(layers, layerId).valueOrUndefined?.id

test("filters by type before id and lists each id once", () => {
	const markers = [marker("juggernog", "perk"), marker("speed-cola", "perk"), marker("spawn")]

	expect(markerFilterId(marker("juggernog", "perk"))).toBe("perk")
	expect(uniqueMarkerIds(markers)).toEqual(["perk", "spawn"])
})

describe("findLayer", () => {
	test("finds a layer by its id, or the first one without an id", () => {
		expect(found("boss")).toBe("boss")
		expect(found(undefined)).toBe("main")
		expect(found("")).toBe("main")
	})

	test("finds a renamed layer by its old id, and nothing for an unknown one", () => {
		expect(found("eidskallen")).toBe("main")
		expect(found("unknown")).toBeUndefined()
	})

	// Shared links still hold these former ids.
	test.each([
		["ashes-of-the-damned", "default-tac-map", "main"],
		["astra-malorum", "main-map", "main"],
		["totenreich", "eidskallen", "main"],
	])("%s still opens ?layer=%s", async (mapId, formerId, id) => {
		const { layers } = await Effect.runPromise(getInteractiveMapConfig(mapId))

		expect(findLayer(layers, formerId).valueOrUndefined?.id).toBe(id)
	})

	test("every layer's id is its slugified title, and no two layers share an id", async () => {
		for (const map of getInteractiveMaps()) {
			const { layers } = await Effect.runPromise(getInteractiveMapConfig(map.id))
			const ids = Arr.flatMap(layers, ({ id, formerIds = [] }) => [id, ...formerIds])

			for (const layer of layers)
				expect({ map: map.id, id: slugify(layer.title) }).toEqual({ map: map.id, id: layer.id })
			expect({ map: map.id, ids: Arr.dedupe(ids) }).toEqual({ map: map.id, ids })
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
