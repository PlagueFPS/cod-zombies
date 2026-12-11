import { Exit } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { expectExitSuccess } from "@/tests/helpers"
import {
	decodeBestiarySearchParams,
	decodeInteractiveMapSearchParams,
	decodeMainQuestSearchParams,
} from "@/utils/validation-schemas"

describe("search param validation schemas", () => {
	test("reads an undefined param as a missing one", () => {
		expect(
			expectExitSuccess(
				decodeMainQuestSearchParams({ page: undefined, sort: undefined, game: undefined }),
			),
		).toEqual({ game: [], time: [], difficulty: [] })
		expect(
			expectExitSuccess(decodeInteractiveMapSearchParams({ include: undefined, layer: undefined })),
		).toEqual({ include: [], exclude: [] })
	})

	test("coerces multi-value params and omits defaults", () => {
		const bestiary = decodeBestiarySearchParams({
			game: "black-ops-6",
			map: ["terminus", "reckoning"],
		})

		const bestiaryValue = expectExitSuccess(bestiary)
		expect(bestiaryValue.game).toEqual(["black-ops-6"])
		expect(bestiaryValue.map).toEqual(["terminus", "reckoning"])
		expect(bestiaryValue.type).toEqual([])
		expect(bestiaryValue.speed).toEqual([])
	})

	test.each([0, -1, 1.5, "abc", null, true, ["1", "2"]])(
		"falls back to page 1 for invalid page %j",
		page => {
			const search = expectExitSuccess(decodeMainQuestSearchParams({ page, sort: "latest" }))
			expect(search).toEqual({ page: 1, sort: "latest", game: [], time: [], difficulty: [] })
		},
	)

	test("leaves a missing page unset", () => {
		const search = expectExitSuccess(decodeMainQuestSearchParams({}))
		expect(search).not.toHaveProperty("page")
	})

	test("accepts known search shape", () => {
		expect(
			Exit.isSuccess(
				decodeMainQuestSearchParams({
					page: 2,
					sort: "latest",
					game: ["black-ops-7"],
					time: [],
					difficulty: "Medium",
				}),
			),
		).toBe(true)
	})

	test("decodes interactive map include, exclude, and layer search params", () => {
		const search = decodeInteractiveMapSearchParams({
			include: "perk",
			exclude: ["label"],
			layer: "boss-fight-arena",
		})

		const searchValue = expectExitSuccess(search)
		expect(searchValue).toEqual({
			include: ["perk"],
			exclude: ["label"],
			layer: "boss-fight-arena",
		})
	})
})
