import { Effect } from "effect"

let isLoading = false

/**
 * Runs one thing that loads code at a time. A request that waits for code another one is loading
 * continues inside that one, and the Workers runtime refuses its response. Each polls a timer of its
 * own, as a lock would wake it from the other request too.
 */
export const inTurn = <A, E, R>(load: Effect.Effect<A, E, R>) =>
	Effect.gen(function* () {
		while (isLoading) yield* Effect.sleep("1 millis")

		isLoading = true

		return yield* Effect.ensuring(
			load,
			Effect.sync(() => {
				isLoading = false
			}),
		)
	})
