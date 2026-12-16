/** @vitest-environment happy-dom */

import type { AotrtChemical } from "@/data/solvers/aotrt-chemical"
import { it, layer } from "@effect/vitest"
import { Effect, Layer, Schema } from "effect"
import { Component } from "effect/ui"
import { Html, HtmlHydrate, HtmlServer } from "effect/ui/html"
import { HtmlPlay, HtmlScene } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { afterEach, describe, expect, vi } from "vite-plus/test"
import { AotrtChemicalTool } from "@/components/solvers/aotrt-chemical-tool"
import { AotrtNumberTool } from "@/components/solvers/aotrt-number-tool"
import {
	AOTRT_O_NUMBER_STORAGE_KEY,
	SaveAotrtONumber,
} from "@/components/solvers/aotrt-o-number-storage"
import { button, expectCopied, field, textOf } from "./reading"

const saveONumber = (oNumber: string) => sessionStorage.setItem(AOTRT_O_NUMBER_STORAGE_KEY, oNumber)

const savedONumber = () => sessionStorage.getItem(AOTRT_O_NUMBER_STORAGE_KEY)

afterEach(() => sessionStorage.removeItem(AOTRT_O_NUMBER_STORAGE_KEY))

const phenol = { chemical: "1,3,5-Tera-Nitra-Phenol" } as const

describe("AotrtNumberTool", () => {
	const enter = Effect.fnUntraced(function* (m: string, topTvNumber: string) {
		const scene = yield* HtmlScene.make(AotrtNumberTool, {})

		return scene.type(field("m"), m).type(field("topTvNumber"), topTvNumber)
	})

	it.effect("asks for both numbers first", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(AotrtNumberTool, {})
			expect(textOf(scene)).toContain("Enter your M and top TV numbers")
		}),
	)

	it.effect("shows and saves the O number for the entered M and top TV number", () =>
		Effect.gen(function* () {
			const scene = yield* enter("7", "61")
			expect(textOf(scene)).toContain("O number = 9")
			expect(textOf(scene)).toContain("TV Color = Middle")
			scene
				.expectExact(SaveAotrtONumber.make({ oNumber: 9 }))
				.resolve(SaveAotrtONumber, Component.noop)
		}),
	)

	it.effect("shows the top TV color when O times M is below the top number", () =>
		Effect.gen(function* () {
			const scene = yield* enter("15", "61")
			expect(textOf(scene)).toContain("O number = 4")
			expect(textOf(scene)).toContain("TV Color = Top")
			scene
				.expectExact(SaveAotrtONumber.make({ oNumber: 4 }))
				.resolve(SaveAotrtONumber, Component.noop)
		}),
	)

	it.effect("asks for positive whole numbers when an entry cannot be used", () =>
		Effect.gen(function* () {
			const unfinished = yield* enter("0", "")
			expect(textOf(unfinished)).toContain("Enter your M and top TV numbers")

			for (const [m, topTvNumber] of [
				["0", "61"],
				["7.5", "61"],
				["-7", "61"],
				["7", "0"],
			] as const) {
				const scene = yield* enter(m, topTvNumber)
				expect(textOf(scene)).toContain("Enter positive whole numbers")
				expect(textOf(scene)).not.toContain("O number")
				scene.expectExact()
			}
		}),
	)
})

const BothTools = Html.component({
	name: "BothTools",
	model: Schema.Struct({}),
	message: Schema.Never,
}).make({
	init: () => ({}),
	update: $ => $.model,
	view: h => h.div.children(AotrtNumberTool(h, {}), AotrtChemicalTool(h, { props: phenol })),
})

layer(TestHost.layer(), { buildPerTest: true })("AotrtChemicalTool", it => {
	const enterDiamond = Effect.fnUntraced(function* (
		chemical: AotrtChemical,
		top: string,
		left: string,
	) {
		const play = yield* HtmlPlay.make(AotrtChemicalTool, { chemical })
		yield* play.type(field("top"), top)
		yield* play.type(field("left"), left)

		return play
	})

	it.effect("subtracts the saved O number from the 1,7 phenol column", () =>
		Effect.gen(function* () {
			saveONumber("4")
			const empty = yield* HtmlPlay.make(AotrtChemicalTool, phenol)
			expect(textOf(empty)).toContain(
				"Enter the Top and Left numbers from the Acetaldehyde diamond",
			)

			const play = yield* enterDiamond(phenol.chemical, "1", "7")
			const text = textOf(play)
			expect(text).not.toContain("O number")
			expect(text).toContain("Step 1 = 24")
			expect(text).toContain("Step 2 = 22")
			expect(text).toContain("Step 3 = 15")
		}),
	)

	it.effect("prints four steps for 3,4-Di-Nitroxy-Methyl-Propane", () =>
		Effect.gen(function* () {
			saveONumber("4")
			const play = yield* enterDiamond("3,4-Di-Nitroxy-Methyl-Propane", "8", "1")
			const text = textOf(play)
			expect(text).toContain("Step 1 = 20")
			expect(text).toContain("Step 2 = 21")
			expect(text).toContain("Step 3 = 25")
			expect(text).toContain("Step 4 = 15")
			expect(text).not.toContain("Step 5")
			yield* expectCopied(play, "Copy chemical steps", "20, 21, 25, 15")

			yield* play.click(button("Reset"))
			yield* play.expect(field("top")).toHaveValue("")
			yield* play.expect(field("left")).toHaveValue("")
			expect(savedONumber()).toBe("4")
		}),
	)

	it.effect("asks for a remembered O number when none is saved", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(AotrtChemicalTool, phenol)
			expect(textOf(play)).toContain("Enter your O number and the Top and Left")
			yield* play.type(field("top"), "1")
			yield* play.type(field("left"), "7")
			expect(textOf(play)).toContain("Enter your O number.")
			expect(textOf(play)).not.toContain("Step 1")

			yield* play.type(field("oNumber"), "4")
			yield* play.expect(field("oNumber")).toBeAbsent()
			expect(savedONumber()).toBe("4")
			expect(textOf(play)).toContain("Step 1 = 24")
			expect(textOf(play)).toContain("Step 2 = 22")
			expect(textOf(play)).toContain("Step 3 = 15")
			expect(textOf(play)).not.toContain("O number")
		}),
	)

	it.effect("rejects an O number the number tool cannot produce", () =>
		Effect.gen(function* () {
			const play = yield* enterDiamond(phenol.chemical, "1", "7")
			yield* play.type(field("oNumber"), "3")
			expect(textOf(play)).toContain("O number must be 2, 4, 5, 6, 8, 9, 11, or 15.")
			expect(textOf(play)).not.toContain("Step 1")
			expect(savedONumber()).toBeNull()
		}),
	)

	it.effect("uses the O number saved by the number tool without asking again", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(BothTools, {})
			yield* play.type(field("top"), "1")
			yield* play.type(field("left"), "7")
			expect(textOf(play)).toContain("Enter your O number.")

			yield* play.type(field("m"), "15")
			yield* play.type(field("topTvNumber"), "61")
			expect(savedONumber()).toBe("4")
			yield* play.expect(field("oNumber")).toBeAbsent()
			expect(textOf(play)).toContain("Step 1 = 24")
			expect(textOf(play)).toContain("Step 2 = 22")
			expect(textOf(play)).toContain("Step 3 = 15")
		}),
	)

	it.effect("solves a reversed diamond as the proper pair", () =>
		Effect.gen(function* () {
			saveONumber("4")
			const play = yield* enterDiamond("Octahydro-2,5-Nitro-3,4,7-Parazokine", "7", "1")
			const text = textOf(play)
			expect(text).toContain("Step 1 = 22")
			expect(text).toContain("Step 2 = 26")
			expect(text).toContain("Step 3 = 23")
		}),
	)

	it.effect("says to view the board in the TV color for any other pair", () =>
		Effect.gen(function* () {
			saveONumber("4")
			const play = yield* enterDiamond("3-Methyl-2,4-Dinitro Benzene", "2", "2")
			const text = textOf(play)
			expect(text).toContain("View the board in your TV color")
			expect(text).not.toContain("Step 1")
		}),
	)

	it.effect("asks for positive whole numbers when an entry cannot be used", () =>
		Effect.gen(function* () {
			saveONumber("4")

			for (const [top, left] of [
				["0", "7"],
				["1.5", "7"],
				["-1", "7"],
				["1", "0"],
			] as const) {
				const play = yield* enterDiamond(phenol.chemical, top, left)
				const text = textOf(play)
				expect(text).toContain("Enter positive whole numbers")
				expect(text).not.toContain("Step 1")
			}
		}),
	)
})

describe("AotrtChemicalTool from the server", () => {
	it.effect("keeps the server's markup, then reads the saved O number", () =>
		Effect.gen(function* () {
			const { html, state } = yield* HtmlServer.renderToHtml(AotrtChemicalTool, phenol)
			const container = document.createElement("div")
			container.innerHTML = html
			document.body.append(container)
			const top = container.querySelector('input[name="top"]')
			expect(container.querySelector('input[name="oNumber"]')).not.toBeNull()

			saveONumber("4")
			yield* Layer.build(HtmlHydrate.hydrate(AotrtChemicalTool, phenol, container, state))
			yield* Effect.promise(() =>
				vi.waitFor(() => expect(container.querySelector('input[name="oNumber"]')).toBeNull()),
			)
			expect(container.querySelector('input[name="top"]')).toBe(top)
		}).pipe(Effect.scoped),
	)
})
