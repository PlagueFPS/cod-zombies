import { it } from "@effect/vitest"
import { Array as Arr, Effect } from "effect"
import { HtmlScene } from "effect/ui/html/testing"
import { Locator } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { TbfbDiskPuzzle } from "@/components/solvers/tbfb-disk-puzzle"
import { button } from "../../locators"
import { labelsOf, textOf, textsOf } from "./reading"

const pressed = Locator.attr("aria-pressed", "true")

const sceneWith = Effect.fnUntraced(function* (labels: ReadonlyArray<string>) {
	const scene = yield* HtmlScene.make(TbfbDiskPuzzle, {})

	for (const label of labels) scene.click(button(label))

	const hiddenNames = Locator.className("sr-only")

	const orderLabels = () =>
		Arr.map(
			Locator.all(scene.root, Locator.tag("li").pipe(Locator.inside(Locator.tag("ul")))),
			item => textsOf({ root: item }, hiddenNames),
		)

	return { scene, orderLabels }
})

describe("TbfbDiskPuzzle", () => {
	it.effect("shows the matching insertion order after four symbols are selected", () =>
		Effect.gen(function* () {
			const { scene, orderLabels } = yield* sceneWith([
				"Three slashes",
				"Wings and diamond",
				"Eagle",
			])

			expect(textOf(scene)).toContain("3 / 4 selected")
			expect(textOf(scene)).not.toContain("Insert the disks")

			scene.click(button("Lambda"))
			expect(textOf(scene)).toContain("Insert the disks from left to right.")
			expect(textOf(scene)).not.toContain("A symbol may have been misread.")
			expect(orderLabels()).toEqual([["Three slashes", "Wings and diamond", "Eagle", "Lambda"]])
			expect(labelsOf(scene, pressed)).toEqual([
				"Wings and diamond",
				"Three slashes",
				"Eagle",
				"Lambda",
			])
		}),
	)

	it.effect("stops at four selections", () =>
		Effect.gen(function* () {
			const { scene, orderLabels } = yield* sceneWith([
				"Three slashes",
				"Wings and diamond",
				"Eagle",
				"Lambda",
			])

			scene.expect(button("Chevron")).toHaveAttribute("aria-disabled", "true")

			scene.click(button("Chevron"))
			expect(labelsOf(scene, pressed)).toEqual([
				"Wings and diamond",
				"Three slashes",
				"Eagle",
				"Lambda",
			])
			expect(orderLabels()).toEqual([["Three slashes", "Wings and diamond", "Eagle", "Lambda"]])

			scene.click(button("Eagle"))
			expect(labelsOf(scene, pressed)).toEqual(["Wings and diamond", "Three slashes", "Lambda"])
			scene.expect(button("Chevron")).toHaveAttribute("aria-disabled", "false")

			scene.click(button("Reset"))
			expect(labelsOf(scene, pressed)).toEqual([])
		}),
	)

	it.effect("shows every matching order when a symbol may have been misread", () =>
		Effect.gen(function* () {
			const { scene, orderLabels } = yield* sceneWith([
				"Slanted N",
				"Eagle",
				"Lambda",
				"Skewed plus",
			])

			expect(textOf(scene)).toContain(
				"These symbols match more than one order. A symbol may have been misread.",
			)
			expect(orderLabels()).toEqual([
				["Eagle", "Lambda", "Skewed plus", "Slanted N"],
				["Lambda", "Skewed plus", "Eagle", "Slanted N"],
			])
		}),
	)

	it.effect("shows one order when two paths agree", () =>
		Effect.gen(function* () {
			const { scene, orderLabels } = yield* sceneWith([
				"Slanted N",
				"Four triangles",
				"X",
				"Wings and diamond",
			])

			expect(textOf(scene)).toContain("Insert the disks from left to right.")
			expect(textOf(scene)).not.toContain("A symbol may have been misread.")
			expect(orderLabels()).toEqual([["Slanted N", "Four triangles", "X", "Wings and diamond"]])
		}),
	)

	it.effect("asks the player to double-check symbols that fit no path", () =>
		Effect.gen(function* () {
			const { scene, orderLabels } = yield* sceneWith(["X", "Slanted N", "Skewed plus", "Eagle"])
			expect(textOf(scene)).toContain(
				"Double-check the symbols on your disks. No path contains all four of them.",
			)
			expect(orderLabels()).toEqual([])
		}),
	)
})
