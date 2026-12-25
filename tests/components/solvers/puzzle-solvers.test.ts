import { it, layer } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator, HtmlPlay, HtmlScene } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { DravakarPuzzle } from "@/components/solvers/dravakar-puzzle"
import { FrozenDawnPillarSolver } from "@/components/solvers/frozen-dawn-pillar-solver"
import { GkValve } from "@/components/solvers/gk-valve"
import { KowakujoPuzzleSolver } from "@/components/solvers/kowakujo-puzzle-solver"
import { ReckoningCode } from "@/components/solvers/reckoning-code"
import { ShadowedThroneStatueSolver } from "@/components/solvers/shadowed-throne-statue-solver"
import { ShatteredVeilCode } from "@/components/solvers/shattered-veil-chalkboard-code"
import { TerminusCode } from "@/components/solvers/terminus-code"
import { button } from "../../locators"
import { expectCopied, countOf, field, textOf, textsOf } from "./reading"

const itemsIn = (list: "ul" | "ol") => Locator.tag("li").pipe(Locator.inside(Locator.tag(list)))

const host = { buildPerTest: true }

layer(TestHost.layer(), host)("FrozenDawnPillarSolver", it => {
	it.effect("prompts until a block is turned, then lists the shots", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(FrozenDawnPillarSolver, {})
			expect(textOf(play)).toContain("Set the blocks to their in-game facings.")
			yield* play.expect(button("Reset")).toBeAbsent()

			yield* play.click(button("Block A, facing front"))
			yield* play.expect(button("Block A, facing right")).toExist()
			expect(textOf(play)).toContain("Solution")
			expect(textOf(play)).toMatch(/Shoot [A-D]\d×/)
			yield* expectCopied(play, "Copy shot counts", "B 3x, C 2x, D 1x")
		}),
	)

	it.effect("reports a full rotation as already solved and resets to the prompt", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(FrozenDawnPillarSolver, {})

			for (const facing of ["front", "right", "back", "left"]) {
				yield* play.click(button(`Block C, facing ${facing}`))
			}

			expect(textOf(play)).toContain("Already solved. Every block faces front.")
			yield* play.expect(button("Copy shot counts")).toBeAbsent()

			yield* play.click(button("Block C, facing front"))
			yield* play.click(button("Reset"))
			yield* play.expect(button("Block C, facing front")).toExist()
			expect(textOf(play)).toContain("Set the blocks to their in-game facings.")
		}),
	)
})

layer(TestHost.layer(), host)("KowakujoPuzzleSolver", it => {
	it.effect("warns about an unsolvable layout and disables reset when every scroll is out", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(KowakujoPuzzleSolver, {})
			expect(textOf(play)).toContain("Toggle the scrolls currently pushed in.")
			yield* play.expect(button("Reset")).toBeDisabled()

			yield* play.click(button("Bottom Left scroll out"))
			expect(textOf(play)).toContain("This layout cannot be solved.")
			yield* play.expect(button("Copy scroll order")).toBeAbsent()

			yield* play.click(button("Bottom Left scroll in"))
			expect(textOf(play)).toContain("Toggle the scrolls currently pushed in.")
		}),
	)

	it.effect("lists the presses, recognises a finished layout, and resets", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(KowakujoPuzzleSolver, {})
			yield* play.click(button("Top Middle scroll out"))
			expect(countOf(play, itemsIn("ol"))).toBeGreaterThan(0)
			yield* expectCopied(play, "Copy scroll order", "Top Left, Top Right, Bottom Middle")

			for (const position of [
				"Top Left",
				"Top Right",
				"Middle Left",
				"Middle",
				"Middle Right",
				"Bottom Left",
				"Bottom Middle",
				"Bottom Right",
			]) {
				yield* play.click(button(`${position} scroll out`))
			}

			expect(textOf(play)).toContain("All scrolls are already pushed in. No presses needed.")
			yield* play.expect(button("Copy scroll order")).toBeAbsent()

			yield* play.click(button("Reset"))
			yield* play.expect(button("Middle scroll out")).toExist()
			yield* play.expect(button("Reset")).toBeDisabled()
		}),
	)
})

layer(TestHost.layer(), host)("ReckoningCode", it => {
	it.effect("finds a two-letter element in either order and caps the selection at two", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(ReckoningCode, {})
			yield* play.click(button("Select e"))
			expect(textOf(play)).toContain("Selected E. Pick the second letter if your element has two.")
			yield* play.click(button("Select h"))
			expect(textOf(play)).toContain("He · helium")
			expect(textOf(play)).toContain("002")
			yield* expectCopied(play, "Copy code", "002")
			yield* play.expect(button("Select n")).toBeDisabled()

			yield* play.click(button("Select e"))
			expect(textOf(play)).toContain("H · hydrogen")
			expect(textOf(play)).toContain("001")

			yield* play.click(button("Reset"))
			expect(textOf(play)).toContain("Pick the letter(s) of the periodic element.")
		}),
	)

	it.effect("only offers letters that share an element with the first", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(ReckoningCode, {})
			yield* play.click(button("Select w"))
			yield* play.expect(button("Select w")).toHaveAttribute("aria-pressed", "true")
			yield* play.expect(button("Select a")).toBeDisabled()
			expect(textOf(play)).toContain("074")
		}),
	)
})

layer(TestHost.layer(), host)("ShadowedThroneStatueSolver", it => {
	const wall = (id: number) => HtmlLocator.role("tab", { name: `Wall ${id}` })

	it.effect("solves the three-statue wall and resets the statues but not the wall", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(ShadowedThroneStatueSolver, {})
			expect(textOf(play)).toContain("Set the statues to their in-game facings.")
			yield* play.expect(button("Reset")).toBeAbsent()
			yield* play.expect(button("Statue D, facing front")).toBeAbsent()

			yield* play.click(button("Statue A, facing front"))
			expect(textOf(play)).toMatch(/Turn statue [ABC]\d×/)
			yield* expectCopied(play, "Copy turn order", "C 1x, B 3x")

			yield* play.click(wall(3))
			yield* play.expect(button("Statue D, facing front")).toExist()
			expect(textOf(play)).toContain(
				"Check statue A. That facing cannot reach the center on this wall.",
			)

			yield* play.click(button("Reset"))
			yield* play.expect(button("Statue A, facing front")).toExist()
			yield* play.expect(button("Statue D, facing front")).toExist()
			yield* play.expect(wall(3)).toHaveAttribute("aria-selected", "true")
			expect(textOf(play)).toContain("Set the statues to their in-game facings.")
		}),
	)

	it.effect("keeps the fourth statue's facing while the three-statue wall hides it", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(ShadowedThroneStatueSolver, {})
			yield* play.click(wall(2))
			yield* play.click(button("Statue D, facing front"))
			yield* play.click(wall(1))
			yield* play.expect(button("Statue D, facing left")).toBeAbsent()
			yield* play.expect(button("Statue C, facing front")).toExist()

			yield* play.click(wall(3))
			yield* play.expect(button("Statue D, facing left")).toExist()
		}),
	)

	it.effect("choosing a wall counts as input", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(ShadowedThroneStatueSolver, {})
			yield* play.click(wall(2))
			expect(textOf(play)).toContain("Already solved. Every statue faces the center.")
			yield* play.expect(button("Reset")).toExist()
			yield* play.expect(button("Copy turn order")).toBeAbsent()
		}),
	)
})

layer(TestHost.layer(), host)("ShatteredVeilCode", it => {
	it.effect("prompts for the missing choice, reveals the code, and allows unpicking", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(ShatteredVeilCode, {})
			expect(textOf(play)).toContain("Select one option from each group.")
			yield* play.expect(button("Reset")).toBeAbsent()

			yield* play.click(button("CRAB"))
			expect(textOf(play)).toContain("Now select your chalkboard letter group.")
			yield* play.click(button("BCDEF"))
			expect(textOf(play)).toContain("5775")
			yield* expectCopied(play, "Copy code", "5775")
			yield* play.click(button("YETI"))
			expect(textOf(play)).toContain("3576")
			yield* play.click(button("YETI"))
			expect(textOf(play)).toContain("Now select your code word.")
			yield* play.expect(button("Copy code")).toBeAbsent()

			yield* play.click(button("Reset"))
			expect(textOf(play)).toContain("Select one option from each group.")
		}),
	)
})

layer(TestHost.layer(), host)("TerminusCode", it => {
	it.effect("waits for every value, shows the three answers, and resets", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(TerminusCode, {})
			expect(textOf(play)).toContain("Enter your X, Y, and Z values above.")
			yield* play.type(field("x"), "10")
			yield* play.type(field("y"), "3")
			expect(textOf(play)).toContain("Enter your X, Y, and Z values above.")
			yield* play.expect(button("Copy code")).toBeAbsent()

			yield* play.type(field("z"), "4")
			expect(textOf(play)).toContain("2X + 1131")
			expect(textOf(play)).toContain("2Z + Y - 56")
			expect(textOf(play)).toContain("|Y + Z - X|3")
			yield* expectCopied(play, "Copy code", "31, 6, 3")

			yield* play.click(button("Reset"))
			yield* play.expect(field("x")).toHaveValue("")
			expect(textOf(play)).toContain("Enter your X, Y, and Z values above.")
		}),
	)

	for (const value of ["100", "-1", "1.5", "abc"]) {
		it.effect(`rejects ${value}`, () =>
			Effect.gen(function* () {
				const play = yield* HtmlPlay.make(TerminusCode, {})
				yield* play.type(field("x"), value)
				yield* play.type(field("y"), "3")
				yield* play.type(field("z"), "4")
				expect(textOf(play)).toContain("Enter positive 1 or 2 digit whole numbers (0–99).")
			}),
		)
	}
})

layer(TestHost.layer(), host)("GkValve", it => {
	const option = (name: string) => HtmlLocator.role("option", { name })

	const prompt = "Pick both valve locations to calculate the pressure settings."

	it.effect("shows the pressures for the chosen route and resets", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(GkValve, {})
			const green = Locator.attr("id", "gk-green-valve")
			const pink = Locator.attr("id", "gk-pink-valve")
			expect(textOf(play)).toContain(prompt)

			yield* play.click(green)
			yield* play.click(option("Armory"))
			yield* play.expect(green).toHaveText("Armory")
			yield* play.expect(button("Reset")).toExist()
			expect(textOf(play)).toContain(prompt)

			yield* play.click(pink)

			const open = Locator.attr("role", "option").pipe(
				Locator.inside(
					Locator.attr("data-open", "").pipe(
						Locator.and(Locator.attr("data-slot", "select-content")),
					),
				),
			)

			expect(textsOf(play, open)).toEqual([
				"Infirmary",
				"Department Store",
				"Supply Depot",
				"Dragon Command",
				"Tank Factory",
			])
			yield* play.click(option("Infirmary"))

			expect(textsOf(play, itemsIn("ul"))).toEqual([
				"Armory2",
				"InfirmaryCylinder",
				"Department Store2",
				"Supply Depot1",
				"Dragon Command2",
				"Tank Factory2",
			])
			yield* expectCopied(
				play,
				"Copy valve settings",
				"Armory: 2, Infirmary: Pink Cylinder, Department Store: 2, Supply Depot: 1, Dragon Command: 2, Tank Factory: 2",
			)

			yield* play.click(button("Reset"))
			yield* play.expect(green).toHaveText("Select Green Light Location")
			expect(textOf(play)).toContain(prompt)
		}),
	)
})

describe("DravakarPuzzle", () => {
	it.effect("reveals switch interactions for the selected phrase", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(DravakarPuzzle, {})
			expect(textOf(scene)).not.toContain("Solution")

			const phrase = HtmlLocator.role("button", {
				name: /I remember the runner that travels to stars/,
			})

			scene.click(phrase)
			expect(textOf(scene)).toContain("Solution: Middle 2x, Right 3x")
			expect(textOf(scene)).not.toContain("Left")

			scene.click(phrase)
			expect(textOf(scene)).not.toContain("Solution")
		}),
	)
})
