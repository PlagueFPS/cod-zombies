import { Array as Arr, Effect } from "effect"
import { Locator } from "effect/ui/testing"
import { expect } from "vite-plus/test"
import { useWorkingClipboard } from "../../clipboard"
import { button } from "../../locators"

/** What a test reads: a Play's mounted tree, or a Scene's view. */
interface Shown {
	readonly root: { readonly container: Locator.Node } | Locator.Node
}

const nodeOf = ({ root }: Shown) => ("container" in root ? root.container : root)

export const field = (name: string) => Locator.attr("name", name)

/** The text a solver shows, read across its child components too. */
export const textOf = (shown: Shown) => Locator.textOf(nodeOf(shown))

export const countOf = (shown: Shown, locator: Locator.Locator) =>
	Locator.all(nodeOf(shown), locator).length

/** The text of each element `locator` matches, in page order. */
export const textsOf = (shown: Shown, locator: Locator.Locator) =>
	Arr.map(Locator.all(nodeOf(shown), locator), Locator.textOf)

/** The accessible names the elements `locator` matches were given, in page order. */
export const labelsOf = (shown: Shown, locator: Locator.Locator) =>
	Arr.map(Locator.all(nodeOf(shown), locator), node => node.attrs?.["aria-label"])

interface Clickable<E> {
	readonly click: (locator: Locator.Locator) => Effect.Effect<unknown, E>
}

/** Presses a copy button and checks what it put on the clipboard. */
export const expectCopied = <E>(play: Clickable<E>, name: string, text: string) =>
	Effect.gen(function* () {
		const writeText = yield* useWorkingClipboard
		yield* play.click(button(name))
		expect(writeText).toHaveBeenCalledWith(text)
	}).pipe(Effect.scoped)
