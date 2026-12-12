import type { AppRoute } from "@/routes"
import { Data } from "effect"

/** What is behind a guide's address. */
export type Lookup<A> = Data.TaggedEnum<{
	Found: { readonly value: A }
	/** The guide exists, but the address has the wrong game or map in it. `route` is the right address. */
	Moved: { readonly route: AppRoute }
	/** Nothing has this id, or its guide isn't out yet. */
	Missing: {}
}>

interface LookupDefinition extends Data.TaggedEnum.WithGenerics<1> {
	readonly taggedEnum: Lookup<this["A"]>
}

export const Lookup = Data.taggedEnum<LookupDefinition>()
