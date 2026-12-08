import { describe, expect, test } from "vite-plus/test"
import { numberRepeats } from "../../effect-ui/src/map/places"

describe("names", () => {
	test("a repeated name gets its count, and a name with an aside takes it inside", () => {
		expect(
			numberRepeats([
				"Door Buy",
				"Door Buy",
				"Spray (Farm Cellar)",
				"Spray (Farm Cellar)",
				"Exfil",
			]),
		).toEqual([
			"Door Buy (1 of 2)",
			"Door Buy (2 of 2)",
			"Spray (Farm Cellar, 1 of 2)",
			"Spray (Farm Cellar, 2 of 2)",
			"Exfil",
		])
	})
})
