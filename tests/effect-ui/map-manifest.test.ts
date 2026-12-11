import { Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { MapId, loadMap, maps } from "../../effect-ui/src/map/maps"

describe("maps", () => {
	test.each(MapId.literals)("%s lists the layers its config has", async mapId => {
		const config = await loadMap(mapId)

		expect(maps[mapId].layers).toEqual(Arr.map(config.layers, ({ id, title }) => ({ id, title })))
	})
})
