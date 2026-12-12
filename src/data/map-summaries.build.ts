import { Array as Arr, Effect, Option, Record as Rec } from "effect"
import {
	getInteractiveMapConfig,
	getInteractiveMaps,
	summarizeMapConfig,
} from "@/data/interactive-map"

const released = Arr.filter(
	getInteractiveMaps(),
	({ state }) => !Option.contains(state, "Coming Soon"),
)

/**
 * Each released map's layer and marker counts, by map id. A Coming Soon map has none: its markers
 * and layers are not final. The map configs are large, so the build counts them.
 */
export default await Effect.forEach(
	released,
	map =>
		getInteractiveMapConfig(map.id).pipe(
			Effect.map(config => [map.id, summarizeMapConfig(config)] as const),
		),
	{ concurrency: 1 },
).pipe(Effect.map(Rec.fromEntries), Effect.runPromise)
