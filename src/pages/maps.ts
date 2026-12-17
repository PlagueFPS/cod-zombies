import { Array as Arr, Option, Record as Rec } from "effect"
import { MapPreviewCard } from "@/components/cards/map-preview-card"
import { getGameByKey } from "@/data/games"
import { getInteractiveMaps } from "@/data/interactive-map"
import mapSummaries from "@/data/map-summaries.build"
import { makeListingPage } from "@/listing/listing-page"
import { AppRoute } from "@/routes"

const maps = getInteractiveMaps()

export const MapsPage = makeListingPage({
	name: "MapsPage",
	title: "Interactive Maps",
	crumb: "Maps",
	description:
		"Interactive maps for Call of Duty: Zombies showcasing locations of weapons, perks, objectives, and more to help guide your experience.",
	image: "/opengraph-images/opengraph-maps.png",
	intro:
		"Browse our collection of interactive maps showcasing key spawn points, locations, and more.",
	kind: "Map",
	filterPlaceholder: "Game",
	toRoute: ({ selection: { game = [] } }) => AppRoute.Maps({ search: { game } }),
	items: maps,
	columns: 3,
	filters: [
		{
			param: "game",
			label: "Game",
			options: Arr.getSomes(
				Arr.map(Arr.dedupe(Arr.map(maps, ({ game }) => game)), game =>
					Option.map(getGameByKey(game), ({ id, title }) => ({ value: id, label: title })),
				),
			),
			match: ({ game }, id) => game === id,
		},
	],
	card: (h, map, { loading }) =>
		MapPreviewCard(h, { map, level: 2, loading, summary: Rec.get(mapSummaries, map.id) }),
})
