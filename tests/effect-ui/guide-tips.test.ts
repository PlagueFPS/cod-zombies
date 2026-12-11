import { Record as Rec } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { tipsOf } from "../../effect-ui/scripts/generate-guide-tips"
import table from "../../effect-ui/src/guides/tips.gen.json"

const guides = import.meta.glob<string>("../../effect-ui/src/guides/*.md", {
	query: "?raw",
	import: "default",
	eager: true,
})

describe("guide tooltips", () => {
	test("the generated table matches the guides and the registries", () => {
		expect(table).toEqual(tipsOf(Rec.values(guides)))
	})
})

test("a tooltip id that isn't in the data fails the generator", () => {
	expect(() => tipsOf([':Perk[]{id="no-such-perk"}'])).toThrow('No Perk has the id "no-such-perk"')
})
