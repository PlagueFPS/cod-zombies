import { layer } from "@effect/vitest"
import { Array as Arr, Effect } from "effect"
import { HtmlPlay } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { expect } from "vite-plus/test"
import { TbfbDiskPuzzle } from "@/components/solvers/tbfb-disk-puzzle"
import { button, labelsOf, textOf, textsOf } from "./reading"

const pressed = Locator.attr("aria-pressed", "true")

const playWith = Effect.fnUntraced(function* (labels: ReadonlyArray<string>) {
	const play = yield* HtmlPlay.make(TbfbDiskPuzzle, {})

	for (const label of labels) yield* play.click(button(label))

	const hiddenNames = Locator.className("sr-only")

	const orderLabels = () =>
		Arr.map(
			Locator.all(play.root.container, Locator.tag("li").pipe(Locator.inside(Locator.tag("ul")))),
			item => textsOf({ root: { container: item } }, hiddenNames),
		)

	return { play, orderLabels }
})

layer(TestHost.layer(), { buildPerTest: true })("TbfbDiskPuzzle", it => {
	it.effect("shows the matching insertion order after four symbols are selected", () =>
		Effect.gen(function* () {
			const { play, orderLabels } = yield* playWith(["Three slashes", "Wings and diamond", "Eagle"])
			expect(textOf(play)).toContain("3 / 4 selected")
			expect(textOf(play)).not.toContain("Insert the disks")

			yield* play.click(button("Lambda"))
			expect(textOf(play)).toContain("Insert the disks from left to right.")
			expect(textOf(play)).not.toContain("A symbol may have been misread.")
			expect(orderLabels()).toEqual([["Three slashes", "Wings and diamond", "Eagle", "Lambda"]])
			expect(labelsOf(play, pressed)).toEqual([
				"Wings and diamond",
				"Three slashes",
				"Eagle",
				"Lambda",
			])
		}),
	)

	it.effect("stops at four selections", () =>
		Effect.gen(function* () {
			const { play, orderLabels } = yield* playWith([
				"Three slashes",
				"Wings and diamond",
				"Eagle",
				"Lambda",
			])

			yield* play.expect(button("Chevron")).toHaveAttribute("aria-disabled", "true")

			yield* play.click(button("Chevron"))
			expect(labelsOf(play, pressed)).toEqual([
				"Wings and diamond",
				"Three slashes",
				"Eagle",
				"Lambda",
			])
			expect(orderLabels()).toEqual([["Three slashes", "Wings and diamond", "Eagle", "Lambda"]])

			yield* play.click(button("Eagle"))
			expect(labelsOf(play, pressed)).toEqual(["Wings and diamond", "Three slashes", "Lambda"])
			yield* play.expect(button("Chevron")).toHaveAttribute("aria-disabled", "false")

			yield* play.click(button("Reset"))
			expect(labelsOf(play, pressed)).toEqual([])
		}),
	)

	it.effect("orders X, N, chevron, and V-shield as N, chevron, X, V-shield", () =>
		Effect.gen(function* () {
			const { play, orderLabels } = yield* playWith([
				"X",
				"Slanted N",
				"Chevron",
				"Wings and diamond",
			])

			expect(textOf(play)).toContain("Insert the disks from left to right.")
			expect(orderLabels()).toEqual([["Slanted N", "Chevron", "X", "Wings and diamond"]])
		}),
	)

	it.effect("shows every matching order when a symbol may have been misread", () =>
		Effect.gen(function* () {
			const { play, orderLabels } = yield* playWith(["Slanted N", "Eagle", "Lambda", "Skewed plus"])
			expect(textOf(play)).toContain(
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
			const { play, orderLabels } = yield* playWith([
				"Slanted N",
				"Four triangles",
				"X",
				"Wings and diamond",
			])

			expect(textOf(play)).toContain("Insert the disks from left to right.")
			expect(textOf(play)).not.toContain("A symbol may have been misread.")
			expect(orderLabels()).toEqual([["Slanted N", "Four triangles", "X", "Wings and diamond"]])
		}),
	)

	it.effect("asks the player to double-check symbols that fit no path", () =>
		Effect.gen(function* () {
			const { play, orderLabels } = yield* playWith(["X", "Slanted N", "Skewed plus", "Eagle"])
			expect(textOf(play)).toContain(
				"Double-check the symbols on your disks. No path contains all four of them.",
			)
			expect(orderLabels()).toEqual([])
		}),
	)
})
