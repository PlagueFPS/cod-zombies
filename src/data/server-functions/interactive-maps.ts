import type { InteractiveMapSummary } from "@/data/interactive-map"
import { createServerFn } from "@tanstack/react-start"
import { Array as Arr, Effect, Option, Record as Rec } from "effect"

/**
 * Summarizes every released interactive map for the listing cards, keyed by map id.
 * It runs on the server so a listing never downloads the map configs.
 * Coming Soon maps are left out: their markers and layers are not final.
 */
export const getInteractiveMapSummaries = createServerFn().handler(async () => {
	const { getInteractiveMaps, getInteractiveMapConfig, summarizeMapConfig } =
		await import("../interactive-map")

	const released = Arr.filter(getInteractiveMaps(), map =>
		Option.match(map.state, { onNone: () => true, onSome: state => state !== "Coming Soon" }),
	)

	const entries = await Effect.forEach(
		released,
		map =>
			getInteractiveMapConfig(map.id).pipe(
				Effect.map(config => Option.some([map.id, summarizeMapConfig(config)] as const)),
				// A map without a config still gets a card. It just shows no counts.
				Effect.orElseSucceed(() => Option.none<readonly [string, InteractiveMapSummary]>()),
			),
		{ concurrency: "unbounded" },
	).pipe(Effect.runPromise)

	return Rec.fromEntries(Arr.getSomes(entries))
})
