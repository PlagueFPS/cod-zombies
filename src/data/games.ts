import { Data, Option } from "effect"
import { type RegistryKeyInput, registryGet, uniqueMap } from "@/data/registry-helpers"
import { capitalize, sortDates } from "@/utils/shared-functions"

export interface Game {
	/** The internal tag to discriminate against for type-narrowing */
	readonly _tag: "Game"
	/** The unique identifier of the game */
	readonly id: string
	/** The title of the game */
	readonly title: string
	/**
	 * Release calendar day as an ISO 8601 date-only string (`YYYY-MM-DD`).
	 */
	readonly releaseDate: string
}

/** Union type of all game keys */
export type GameKey = Parameters<typeof GAMES.get>[0]

/** Gets all games.
 * @returns An array of all games.
 */
export const getGames = (): Game[] =>
	[...GAMES.values()].sort((a, b) => sortDates(b.releaseDate, a.releaseDate))

/** Gets a game by its key.
 * @param key The key of the game.
 * @returns The game.
 */
export const getGameByKey = (key: RegistryKeyInput<GameKey>) => registryGet(GAMES, key)

/** @returns The title of the game with the given id, or the capitalized id when no game has it */
export const getGameTitle = (id: string) =>
	getGameByKey(id).pipe(
		Option.map(game => game.title),
		Option.getOrElse(() => capitalize(id)),
	)

class GameRecord extends Data.TaggedClass("Game")<Omit<Game, "_tag">> {}

const makeGame = <T extends string>(identifier: T, game: Omit<Game, "_tag" | "id">): [T, Game] => [
	identifier,
	new GameRecord({ id: identifier, ...game }),
]

const GAMES = uniqueMap([
	makeGame("world-at-war", {
		title: "World at War",
		releaseDate: "2008-11-11",
	}),
	makeGame("black-ops-1", {
		title: "Black Ops 1",
		releaseDate: "2010-11-09",
	}),
	makeGame("black-ops-2", {
		title: "Black Ops 2",
		releaseDate: "2012-11-12",
	}),
	makeGame("advanced-warfare", {
		title: "Advanced Warfare",
		releaseDate: "2014-11-04",
	}),
	makeGame("black-ops-3", {
		title: "Black Ops 3",
		releaseDate: "2015-11-06",
	}),
	makeGame("infinite-warfare", {
		title: "Infinite Warfare",
		releaseDate: "2016-11-04",
	}),
	makeGame("wwii", {
		title: "WWII",
		releaseDate: "2017-11-03",
	}),
	makeGame("black-ops-4", {
		title: "Black Ops 4",
		releaseDate: "2018-10-11",
	}),
	makeGame("black-ops-cold-war", {
		title: "Black Ops Cold War",
		releaseDate: "2020-11-13",
	}),
	makeGame("vanguard", {
		title: "Vanguard",
		releaseDate: "2021-11-05",
	}),
	makeGame("black-ops-6", {
		title: "Black Ops 6",
		releaseDate: "2024-10-25",
	}),
	makeGame("black-ops-7", {
		title: "Black Ops 7",
		releaseDate: "2025-11-14",
	}),
])
