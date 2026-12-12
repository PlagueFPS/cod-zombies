import { Effect, Schema } from "effect"
import { Mount } from "effect/ui"

/** Images that finished loading this session. They are in the browser cache, so they appear without a fade. */
const loaded = new Set<string>()

const watch = (image: HTMLImageElement, fade: boolean) => {
	const src = image.getAttribute("src") ?? ""

	const onLoad = () => {
		loaded.add(src)

		if (image.dataset["load"] === "pending") image.dataset["load"] = "loaded"
	}

	const onError = () => {
		image.dataset["load"] = "failed"
	}

	// The browser can finish a server-rendered image before the page hydrates. Only an image that is
	// still pending is hidden and faded in, so one already painted never blinks.
	if (image.complete) {
		if (image.naturalWidth === 0) onError()
		else onLoad()
	} else if (fade && !loaded.has(src)) image.dataset["load"] = "pending"

	// The fade is over, and with it the spinner behind it.
	const onFaded = () => {
		delete image.dataset["load"]
	}

	image.addEventListener("load", onLoad)
	image.addEventListener("error", onError)
	image.addEventListener("animationend", onFaded)

	return () => {
		image.removeEventListener("load", onLoad)
		image.removeEventListener("error", onError)
		image.removeEventListener("animationend", onFaded)
	}
}

/**
 * Marks an image with `data-load`, which the classes around it read: `pending`
 * and then `loaded` when it fades in, and `failed` when there is nothing to show.
 */
export const LoadState = Mount.make(
	"LoadState",
	{ args: { fade: Schema.Boolean } },
	(image: HTMLImageElement, { fade }) =>
		Effect.acquireRelease(
			Effect.sync(() => watch(image, fade)),
			stop => Effect.sync(stop),
		).pipe(Effect.andThen(Effect.never)),
)
