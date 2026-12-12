import { Array as Arr } from "effect"
import { HtmlLocator } from "effect/ui/html/testing"
import { Locator } from "effect/ui/testing"

interface Played {
	readonly root: { readonly container: Locator.Node }
}

export const button = (name: string) => HtmlLocator.role("button", { name })

export const field = (name: string) => Locator.attr("name", name)

/** The text a solver shows, read across its child components too. */
export const textOf = ({ root }: Played) => Locator.textOf(root.container)

export const countOf = ({ root }: Played, locator: Locator.Locator) =>
	Locator.all(root.container, locator).length

/** The text of each element `locator` matches, in page order. */
export const textsOf = ({ root }: Played, locator: Locator.Locator) =>
	Arr.map(Locator.all(root.container, locator), Locator.textOf)

/** The accessible names the elements `locator` matches were given, in page order. */
export const labelsOf = ({ root }: Played, locator: Locator.Locator) =>
	Arr.map(Locator.all(root.container, locator), node => node.attrs?.["aria-label"])
