import { Array as Arr } from "effect"
import { RelicCard } from "@/components/cards/relic-card"
import { getMaps } from "@/data/maps"
import { getRelics } from "@/data/relics"
import { makeListingPage } from "@/listing/listing-page"
import { relicTypeSlug } from "@/listing/relic-filters"
import { AppRoute } from "@/routes"
import { sortDates, sortRelicTypes } from "@/utils/sort"
import { sortEstimatedTime } from "@/utils/time-range"

const relics = getRelics()

export const RelicsPage = makeListingPage({
	name: "RelicsPage",
	title: "Cursed Relics",
	crumb: "Relics",
	description: "Learn how to unlock the most desired relics in Black Ops 7's Cursed mode.",
	image: "/opengraph-images/opengraph-relics.png",
	intro: "View all discovered relics hidden within the Cursed mode on each map.",
	kind: "Relic",
	filterPlaceholder: "Map, Type",
	toRoute: ({ page, sort, selection: { map = [], type = [] } }) =>
		AppRoute.Relics({ search: { page, sort, map, type } }),
	items: relics,
	pageSize: 12,
	filters: [
		{
			param: "type",
			label: "Type",
			options: Arr.map(Arr.dedupe(Arr.map(relics, ({ type }) => type)), type => ({
				value: relicTypeSlug(type),
				label: type,
			})),
			match: ({ type }, slug) => relicTypeSlug(type) === slug,
		},
		{
			param: "map",
			label: "Map",
			options: Arr.map(
				Arr.filter(getMaps(), map => Arr.some(relics, relic => relic.map === map.id)),
				({ id, title }) => ({ value: id, label: title }),
			),
			match: ({ map }, id) => map === id,
		},
	],
	sorts: [
		{
			key: "discovered-desc",
			label: "Newest Discovered",
			compare: (a, b) => sortDates(b.discoveredDate, a.discoveredDate),
		},
		{
			key: "discovered-asc",
			label: "Oldest Discovered",
			compare: (a, b) => sortDates(a.discoveredDate, b.discoveredDate),
		},
		{
			key: "type-asc",
			label: "Type: Grim to Wicked",
			compare: (a, b) => sortRelicTypes(a.type, b.type),
		},
		{
			key: "type-desc",
			label: "Type: Wicked to Grim",
			compare: (a, b) => sortRelicTypes(b.type, a.type),
		},
		{
			key: "time-asc",
			label: "Unlock Time: Shortest to Longest",
			compare: (a, b) => sortEstimatedTime(a.estimatedTimeMins, b.estimatedTimeMins),
		},
		{
			key: "time-desc",
			label: "Unlock Time: Longest to Shortest",
			compare: (a, b) => sortEstimatedTime(b.estimatedTimeMins, a.estimatedTimeMins),
		},
	],
	card: (h, relic, { loading }) => RelicCard(h, { relic, loading }),
})
