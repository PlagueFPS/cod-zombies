import { Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { AppRoute } from "@/routes"

const open = (address: string) => Option.getOrThrow(AppRoute.parse(address))

const noFilters = { game: [], time: [], difficulty: [] }

describe("an address's search params", () => {
	test("show page 1 without filters when there are none", () => {
		expect(open("/main-quests")).toMatchObject({
			search: { page: 1, ...noFilters },
		})
	})

	test("read one value and repeated values as a list", () => {
		expect(open("/bestiary?game=black-ops-6&map=terminus&map=reckoning")).toMatchObject({
			search: { game: ["black-ops-6"], map: ["terminus", "reckoning"], type: [], speed: [] },
		})
	})

	test("read the JSON lists of older shared links", () => {
		const maps = encodeURIComponent('["terminus","reckoning"]')

		expect(open(`/bestiary?map=${maps}`)).toMatchObject({
			search: { map: ["terminus", "reckoning"] },
		})
	})

	test.each(["0", "-1", "1.5", "abc", ""])("show page 1 for the invalid page %j", page => {
		expect(open(`/main-quests?page=${page}&sort=latest`)).toMatchObject({
			search: { page: 1, sort: "latest", ...noFilters },
		})
	})

	test("say what a map shows, hides and which layer is open", () => {
		expect(open("/maps/terminus?include=perk&exclude=label&layer=boss-fight-arena")).toMatchObject({
			params: { mapId: "terminus" },
			search: { include: ["perk"], exclude: ["label"], layer: "boss-fight-arena" },
		})
	})
})
