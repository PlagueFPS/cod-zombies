import { Array as Arr, Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { locations, valveSettings } from "@/data/solvers/gk-values"

describe("valveSettings", () => {
	test("gives every location of every pair a pressure, except the pink cylinder", () => {
		for (const green of locations) {
			for (const pink of Arr.filter(locations, location => location !== green)) {
				const settings = valveSettings(green, pink)

				expect(Arr.map(settings, setting => setting.name)).toEqual([...locations])
				expect(
					Arr.map(
						Arr.filter(settings, setting => Option.isNone(setting.pressure)),
						setting => setting.name,
					),
				).toEqual([pink])
			}
		}
	})

	test("is empty until both ends form a route", () => {
		expect(valveSettings("", "")).toEqual([])
		expect(valveSettings("Armory", "")).toEqual([])
		expect(valveSettings("Armory", "Armory")).toEqual([])
	})
})
