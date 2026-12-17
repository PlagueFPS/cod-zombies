import { Array as Arr } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { getGames, getGameTitle } from "@/data/games"
import { assertSortedDescByDate } from "@/tests/helpers"

describe("getGames", () => {
	test("sorted by release date descending", () => {
		const dates = Arr.map(getGames(), g => g.releaseDate)
		expect(dates.length).toBeGreaterThan(1)
		assertSortedDescByDate(dates)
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
