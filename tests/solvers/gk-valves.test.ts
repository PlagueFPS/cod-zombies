import { Array as Arr, Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { locations, valveRoutes } from "@/data/gk-values"
import {
	formatValveSettings,
	hasValveSelection,
	initialValves,
	selectableLocations,
	updateValves,
	ValveMessage,
	valveSettings,
} from "@/solvers/gk-valves"

describe("updateValves", () => {
	test("sets each end and resets both", () => {
		const green = updateValves(initialValves, ValveMessage.GreenSelected({ location: "Armory" }))
		const both = updateValves(green, ValveMessage.PinkSelected({ location: "Infirmary" }))

		expect(hasValveSelection(initialValves)).toBe(false)
		expect(hasValveSelection(green)).toBe(true)
		expect(both).toEqual({ green: "Armory", pink: "Infirmary" })
		expect(updateValves(both, ValveMessage.Reset())).toBe(initialValves)
	})
})

describe("valveSettings", () => {
	test("lists every location for every pair, with no pressure at the pink cylinder", () => {
		for (const green of locations) {
			for (const pink of selectableLocations(green)) {
				const settings = valveSettings({ green, pink })

				expect(Arr.map(settings, setting => setting.name)).toEqual([...locations])
				expect(Arr.map(settings, setting => Option.getOrNull(setting.pressure))).toEqual(
					Arr.map(locations, name => valveRoutes[`${green} to ${pink}`]?.[name]),
				)
			}
		}
	})

	test("is empty until both ends form a route", () => {
		expect(valveSettings(initialValves)).toEqual([])
		expect(valveSettings({ green: "Armory", pink: "" })).toEqual([])
		expect(valveSettings({ green: "Armory", pink: "Armory" })).toEqual([])
	})
})

test("formats pressures and the pink cylinder", () => {
	expect(formatValveSettings(valveSettings({ green: "Armory", pink: "Infirmary" }))).toBe(
		"Armory: 2, Infirmary: Pink Cylinder, Department Store: 2, Supply Depot: 1, Dragon Command: 2, Tank Factory: 2",
	)
})
