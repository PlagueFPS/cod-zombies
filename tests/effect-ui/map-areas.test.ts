import { Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { MapId, allLayers, layerOf } from "../../effect-ui/src/map/maps"
import { isLabel, placesOf } from "../../effect-ui/src/map/places"

const layers = Arr.flatMap(MapId.literals, allLayers)

describe("areas", () => {
	test.each(Arr.map(layers, ref => [ref.layerId, ref] as const))(
		"every marker on %s sits in one of its layer's named areas",
		(_, ref) => {
			const places = placesOf(layerOf(ref))
			const names = new Set(Arr.map(Arr.filter(places, isLabel), place => place.marker.id))

			for (const place of Arr.filter(places, place => !isLabel(place)))
				expect({ key: place.key, named: names.has(place.area ?? "") }).toEqual({
					key: place.key,
					named: true,
				})
		},
	)
})
