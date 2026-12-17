import type { Scope } from "effect"
import type { View } from "effect/ui"

/** The options every styled view function takes: classes that win over its own. */
export interface Styled {
	readonly class?: string | undefined
}

/**
 * One child a wrapper draws for its caller, or nothing. Its `R` allows only the `Scope` a mount
 * runs in, so a component whose services aren't provided doesn't compile here.
 */
export type Slot<M> = View.Input<M, Scope.Scope>

/** What a function that always draws something returns. */
export type Drawn<M> = View.Content<M, Scope.Scope>
