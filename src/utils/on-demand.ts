import { Effect, Predicate, Schema, SchemaGetter, SchemaIssue } from "effect"

/**
 * Values that each have a code chunk of their own, such as guides.
 *
 * Its `schema` writes a value down as its id alone, as a page already loads the value's code. Reading
 * an id back finds only what is loaded, so the browser loads a page's content before it takes over
 * from the server.
 */
export const onDemand = <A extends object>(load: (id: string) => Promise<A>) => {
	const values = new Map<string, A>()
	const ids = new WeakMap<A, string>()

	return {
		load: async (id: string) => {
			const kept = values.get(id)

			if (kept !== undefined) return kept
			const value = await load(id)

			// An id that names nothing has failed by now, so made-up ones never fill this.
			values.set(id, value)
			ids.set(value, id)

			return value
		},
		schema: Schema.String.pipe(
			Schema.decodeTo(
				Schema.declare((value): value is A => Predicate.isObject(value)),
				{
					decode: SchemaGetter.transformEffect((id: string) =>
						Effect.fromNullishOr(values.get(id)).pipe(
							Effect.mapError(
								() => new SchemaIssue.InvalidValue({ message: `${id} isn't loaded` }),
							),
						),
					),
					encode: SchemaGetter.transformEffect((value: A) =>
						Effect.fromNullishOr(ids.get(value)).pipe(
							Effect.mapError(
								() => new SchemaIssue.InvalidValue({ message: "It wasn't loaded by an id" }),
							),
						),
					),
				},
			),
		),
	}
}
