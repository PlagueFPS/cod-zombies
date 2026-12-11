import { Option } from "effect"
import { describe, expect, it } from "vite-plus/test"
import { oldLayerLink } from "../../effect-ui/src/routes"

const moved = (path: string) => Option.getOrUndefined(oldLayerLink(new URL(path, "https://x.test")))

describe("old ?layer= links", () => {
	it("move a layer that still exists into the path", () => {
		expect(moved("/maps/astra-malorum?layer=mars")).toBe("/maps/astra-malorum/mars")
	})

	it("send a renamed base layer to the map's own URL", () => {
		expect(moved("/maps/terminus?layer=terminus")).toBe("/maps/terminus")
		expect(moved("/maps/astra-malorum?layer=main-map")).toBe("/maps/astra-malorum")
	})

	it("send a removed layer to the map's own URL", () => {
		expect(moved("/maps/ashes-of-the-damned?layer=lower-zarya")).toBe("/maps/ashes-of-the-damned")
	})

	it("keep the filters", () => {
		expect(moved("/maps/astra-malorum?layer=mars&exclude=perk&exclude=trap")).toBe(
			"/maps/astra-malorum/mars?exclude=perk&exclude=trap",
		)
	})

	it("leave other URLs alone", () => {
		expect(moved("/maps/terminus")).toBeUndefined()
		expect(moved("/maps/terminus/underground?layer=main")).toBeUndefined()
		expect(moved("/maps/not-a-map?layer=main")).toBeUndefined()
	})
})
