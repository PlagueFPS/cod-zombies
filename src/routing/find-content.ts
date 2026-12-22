import type { MapConfig } from "@/data/interactive-map"
import type { Guide } from "@/guides/guide"
import type { AppRoute } from "@/routes"
import { Match } from "effect"
import { guides } from "@/guides/guide-query"
import { mapConfigs } from "@/map/map-config-query"
import { Lookup, mapLookup } from "@/routing/lookup"

/** What a page shows besides its record: the guide, or the map's markers. */
export interface Content {
	/** The module that holds it, by its path from the project root. */
	readonly module: string
	readonly load: () => Promise<Guide | MapConfig>
}

const guideAt = (path: string): Content => ({
	module: `src/${path}.md`,
	load: () => guides.load(path),
})

/**
 * Finds what is behind a detail page's address, as the page itself does, and null for any other page.
 * Only the records of the page's own kind load, so they stay out of every entry.
 */
export const findContent = Match.type<AppRoute>().pipe(
	Match.withReturnType<Promise<Lookup<Content>> | null>(),
	Match.tags({
		MainQuest: async ({ params }) => {
			const { findMainQuest } = await import("../data/maps")

			return mapLookup(findMainQuest(params), ({ content }) => guideAt(content))
		},
		SideQuest: async ({ params }) => {
			const { findSideQuest } = await import("../data/side-quests")

			return mapLookup(findSideQuest(params), ({ quest }) => guideAt(quest.content))
		},
		Relic: async ({ params }) => {
			const { findRelic } = await import("../data/relics")

			return mapLookup(findRelic(params), ({ relic }) => guideAt(relic.content))
		},
		Zombie: async ({ params }) => {
			const { findZombie } = await import("../data/zombies")

			return mapLookup(findZombie(params), zombie => guideAt(zombie.combatStrategy))
		},
		Map: async ({ params: { mapId }, search }) => {
			const { findInteractiveMap, findInteractiveMapLayer } =
				await import("../data/interactive-map")

			if (!Lookup.$is("Found")(findInteractiveMap({ mapId }))) return Lookup.Missing()
			const config = await mapConfigs.load(mapId)

			return mapLookup(findInteractiveMapLayer(config, { mapId, layerId: search.layer }), () => ({
				module: `src/data/map-configs/${mapId}.ts`,
				load: () => Promise.resolve(config),
			}))
		},
	}),
	Match.orElse(() => null),
)

/** Loads what a page shows besides its record, if it has any. */
export const loadContent = async (route: AppRoute) => {
	const content = await findContent(route)

	if (content !== null && !Lookup.$is("Missing")(content)) await content.value.load()
}
