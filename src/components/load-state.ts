import { Effect } from "effect"
import { Mount } from "effect/ui"

/** Images shown this session. They are in the browser's cache, so they appear without a fade. */
const shown = new Set<string>()

const isShown = ({ complete, naturalWidth }: HTMLImageElement) => complete && naturalWidth > 0

/**
 * Marks an image shown before, or one that had loaded before it was added to the page, whose `load`
 * event never reached the page. The script in `index.html` marks every other one as it loads.
 */
export const LoadState = Mount.make("LoadState", {}, (image: HTMLImageElement) =>
	Effect.acquireRelease(
		Effect.sync(() => {
			if (shown.has(image.src)) image.dataset["load"] ??= "cached"
			else if (image.complete) image.dataset["load"] ??= isShown(image) ? "loaded" : "failed"
		}),
		() =>
			Effect.sync(() => {
				if (isShown(image)) shown.add(image.src)
			}),
	).pipe(Effect.andThen(Effect.never)),
)
