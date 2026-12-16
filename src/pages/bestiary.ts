import type { Zombie } from "@/data/zombies"
import { Array as Arr, Option } from "effect"
import { BestiaryCard } from "@/components/cards/bestiary-card"
import { getAmmoModByKey } from "@/data/ammo-mods"
import { getGames } from "@/data/games"
import { getMaps } from "@/data/maps"
import { getZombies, getZombieWeaknessesByGame, zombieHasWeakness } from "@/data/zombies"
import { makeListingPage } from "@/listing/listing-page"
import { AppRoute } from "@/routes"
import { slugify } from "@/utils/format"
import { sortDates, sortZombieSpeeds, sortZombieTypes } from "@/utils/sort"

const zombies = getZombies()

/** The basic zombie is in every game and on every map, so its entry lists none. */
const isEverywhere = (zombie: Zombie) => zombie.id === "zombie"

const bySlug = (names: ReadonlyArray<string>) =>
	Arr.map(names, name => ({ value: slugify(name), label: name }))

export const BestiaryPage = makeListingPage({
	name: "BestiaryPage",
	title: "Bestiary",
	description:
		"Discover the weaknesses, behavior, and strategies for defeating all enemy types in Call of Duty: Zombies.",
	image: "/opengraph-images/opengraph-bestiary.png",
	intro:
		"Discover the weaknesses, behavior, and strategies for defeating all enemy types in Call of Duty: Zombies.",
	kind: "Zombie",
	filterPlaceholder: "Type, Speed, Game, Map, or Weakness",
	toRoute: ({
		page,
		sort,
		selection: { game = [], map = [], type = [], speed = [], weakness = [] },
	}) => AppRoute.Bestiary({ search: { page, sort, game, map, type, speed, weakness } }),
	items: zombies,
	pageSize: 12,
	filters: [
		{
			param: "type",
			label: "Type",
			options: bySlug(Arr.dedupe(Arr.map(zombies, ({ type }) => type)).sort(sortZombieTypes)),
			match: ({ type }, slug) => slugify(type) === slug,
		},
		{
			param: "speed",
			label: "Speed",
			options: bySlug(Arr.dedupe(Arr.map(zombies, ({ speed }) => speed)).sort(sortZombieSpeeds)),
			match: ({ speed }, slug) => slugify(speed) === slug,
		},
		{
			param: "weakness",
			label: "Weakness",
			options: Arr.getSomes(
				Arr.map(
					Arr.dedupe(
						Arr.flatMap(zombies, zombie =>
							Arr.flatMap(getZombieWeaknessesByGame(zombie), ({ weaknesses }) => weaknesses),
						),
					),
					weakness =>
						Option.map(getAmmoModByKey(weakness), ({ title }) => ({
							value: weakness,
							label: title,
						})),
				),
			),
			match: (zombie, weakness, { game }) => zombieHasWeakness(zombie, weakness, game),
		},
		{
			param: "game",
			label: "Game",
			options: Arr.map(getGames(), ({ id, title }) => ({ value: id, label: title })),
			match: (zombie, id) => isEverywhere(zombie) || Arr.some(zombie.games, game => game === id),
		},
		{
			param: "map",
			label: "Map",
			options: Arr.map(getMaps(), ({ id, title }) => ({ value: id, label: title })),
			match: (zombie, id) => isEverywhere(zombie) || Arr.some(zombie.maps, map => map === id),
		},
	],
	sorts: [
		{
			key: "latest",
			label: "Latest",
			compare: (a, b) => sortDates(b.releaseDate, a.releaseDate),
		},
		{
			key: "oldest",
			label: "Oldest",
			compare: (a, b) => sortDates(a.releaseDate, b.releaseDate),
		},
		{
			key: "type-asc",
			label: "Type: Normal to Boss",
			compare: (a, b) => sortZombieTypes(a.type, b.type),
		},
		{
			key: "type-desc",
			label: "Type: Boss to Normal",
			compare: (a, b) => sortZombieTypes(b.type, a.type),
		},
		{
			key: "speed-asc",
			label: "Speed: Slowest to Fastest",
			compare: (a, b) => sortZombieSpeeds(a.speed, b.speed),
		},
		{
			key: "speed-desc",
			label: "Speed: Fastest to Slowest",
			compare: (a, b) => sortZombieSpeeds(b.speed, a.speed),
		},
	],
	card: (h, zombie, { loading, selection }) =>
		BestiaryCard(h, { zombie, loading, games: selection.game }),
})
