import type { AppRoute } from "@/routes"
import { Data } from "effect"

/** What is behind a guide's address. */
export type Lookup<A> = Data.TaggedEnum<{
	Found: { readonly value: A }
	/** The guide exists, but the address has the wrong game or map in it. `route` is the right address. */
	Moved: { readonly value: A; readonly route: AppRoute }
	/** Nothing has this id, or its guide isn't out yet. */
	Missing: {}
}>

interface LookupDefinition extends Data.TaggedEnum.WithGenerics<1> {
	readonly taggedEnum: Lookup<this["A"]>
}

export const Lookup = Data.taggedEnum<LookupDefinition>()

export const mapLookup = <A, B>(lookup: Lookup<A>, f: (value: A) => B): Lookup<B> =>
	Lookup.$match(lookup, {
		Found: ({ value }) => Lookup.Found({ value: f(value) }),
		Moved: ({ value, route }) => Lookup.Moved({ value: f(value), route }),
		Missing: () => Lookup.Missing(),
	})
