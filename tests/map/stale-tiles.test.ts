import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Schema } from "effect"
import { describe, expect } from "vite-plus/test"
import { staleTiles } from "@/map/sharpen"

const Key = Schema.Literals(["a", "b", "c", "d", "e", "f"])

const Situation = Schema.Struct({
	drawn: Schema.Array(
		Schema.Struct({ key: Key, level: Schema.Literals([1, 2, 3]), loaded: Schema.Boolean }),
	),
	wanted: Schema.Array(Key),
	level: Schema.Literals([0, 1, 2, 3]),
})

const read = ({ drawn, wanted, level }: typeof Situation.Type) => {
	const tiles = new Map(Arr.map(drawn, ({ key, ...tile }) => [key, tile] as const))
	const stale = new Set(staleTiles(tiles, new Set(wanted), level))

	return { tiles, stale, isCovered: Arr.every(wanted, key => tiles.get(key)?.loaded === true) }
}

describe("staleTiles", () => {
	it.prop("never takes a wanted tile", [Arbitrary.schema(Situation)], ([situation]) => {
		const { stale } = read(situation)

		for (const key of situation.wanted) expect(stale.has(key)).toBe(false)
	})

	it.prop(
		"keeps another level until every wanted tile has loaded, then takes the rest",
		[Arbitrary.schema(Situation)],
		([situation]) => {
			const { tiles, stale, isCovered } = read(situation)
			const wanted = new Set<string>(situation.wanted)

			for (const [key, tile] of tiles)
				if (!wanted.has(key))
					expect(stale.has(key)).toBe(isCovered || tile.level === situation.level)
		},
	)
})
