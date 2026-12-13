import { Array as Arr, Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { locations, valveRoutes, valveSettings } from "@/data/gk-values"

describe("valveSettings", () => {
	test("lists every location for every pair, with no pressure at the pink cylinder", () => {
		for (const green of locations) {
			for (const pink of Arr.filter(locations, location => location !== green)) {
				const settings = valveSettings(green, pink)

				expect(Arr.map(settings, setting => setting.name)).toEqual([...locations])
				expect(Arr.map(settings, setting => Option.getOrNull(setting.pressure))).toEqual(
					Arr.map(locations, name => valveRoutes[`${green} to ${pink}`]?.[name]),
				)
			}
		}
	})

	test("is empty until both ends form a route", () => {
		expect(valveSettings("", "")).toEqual([])
		expect(valveSettings("Armory", "")).toEqual([])
		expect(valveSettings("Armory", "Armory")).toEqual([])
	})
})
