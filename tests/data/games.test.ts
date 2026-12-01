import { Option, Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { getGameByKey, getGames, getGameTitle } from "@/data/games"
import { assertSortedDescByDate } from "@/tests/helpers"

describe("getGames", () => {
	test("sorted by release date descending", () => {
		const dates = Arr.map(getGames(), g => g.releaseDate)
		expect(dates.length).toBeGreaterThan(1)
		assertSortedDescByDate(dates)
	})
})

describe("getGameByKey", () => {
	test("returns the game by its key when it exists", () => {
		const game = getGameByKey("world-at-war").pipe(Option.getOrThrow)
		expect(game._tag).toBe("Game")
		expect(game.id).toBe("world-at-war")
	})

	test("returns None when the game does not exist", () => {
		const game = getGameByKey("invalid-game")
		expect(Option.isNone(game)).toBe(true)
	})
})

describe("getGameTitle", () => {
	test("returns the title of every game", () => {
		Arr.forEach(getGames(), game => expect(getGameTitle(game.id)).toBe(game.title))
	})

	test("falls back to the capitalized id for an unknown game", () => {
		expect(getGameTitle("not-a-game")).toBe("Not A Game")
	})
})
