import { Array as Arr, Effect, Predicate, Stream } from "effect"
import { Subscription } from "effect/ui"

/** Whether links here get no hover, and the reader hasn't asked to save data. */
const isWorthwhile = () =>
	window.matchMedia("(hover: none)").matches &&
	!(
		Predicate.hasProperty(navigator, "connection") &&
		Predicate.hasProperty(navigator.connection, "saveData") &&
		navigator.connection.saveData === true
	)

const pageLoaded = Effect.callback<void>(resume => {
	if (document.readyState === "complete") return resume(Effect.void)
	const done = () => resume(Effect.void)

	window.addEventListener("load", done, { once: true })

	return Effect.sync(() => window.removeEventListener("load", done))
})

/**
 * Loads the code that every item of a list opens with, once the list has loaded, on devices without
 * hover. A mouse loads it as it nears a link, but a tap leaves almost no time to. An item's own text
 * still waits for the tap.
 */
export const warmPageCode = (list: string, loads: ReadonlyArray<() => Promise<void>>) =>
	Subscription.make(
		`warmPageCode/${list}`,
		Stream.fromEffectDrain(
			Effect.gen(function* () {
				if (!isWorthwhile()) return
				yield* pageLoaded
				// Safari has no `requestIdleCallback`. The list's own work is over by now.
				yield* Effect.sleep("300 millis")
				yield* Effect.promise(() => Promise.allSettled(Arr.map(loads, load => load())))
			}),
		),
	)
