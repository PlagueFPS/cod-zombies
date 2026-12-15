import { Effect } from "effect"
import { Mount } from "effect/ui"

const FADING = "img[data-fade]"

/** Images shown this session. They are in the browser's cache, so they appear without a fade. */
const shown = new Set<string>()

const isShown = ({ complete, naturalWidth }: HTMLImageElement) => complete && naturalWidth > 0

/** The fading images at or under a node. */
const imagesIn = (node: Node): Iterable<HTMLImageElement> =>
	node instanceof HTMLImageElement
		? node.matches(FADING)
			? [node]
			: []
		: node instanceof Element
			? node.querySelectorAll<HTMLImageElement>(FADING)
			: []

/**
 * Marks an image shown before, or one that had loaded before it was added to the page, whose `load`
 * event never reached the page. Its figure takes the same mark, for its spinner and placeholder.
 */
const mark = (image: HTMLImageElement) => {
	if (shown.has(image.src)) image.dataset["load"] ??= "cached"
	else if (image.complete) image.dataset["load"] ??= isShown(image) ? "loaded" : "failed"

	const state = image.dataset["load"]
	const figure = image.closest("figure")

	if (state === undefined) figure?.removeAttribute("data-load")
	else figure?.setAttribute("data-load", state)
}

/**
 * Marks each fading image under the element as it is added, and remembers the shown ones as they go.
 * The script in `index.html` marks every other one as it loads. One watcher serves the whole page, so
 * a guide's many images don't each need a mount of their own.
 */
export const WatchImages = Mount.make("WatchImages", {}, (root: HTMLElement) =>
	Effect.acquireRelease(
		Effect.sync(() => {
			for (const image of imagesIn(root)) mark(image)

			const observer = new MutationObserver(records => {
				for (const { addedNodes, removedNodes } of records) {
					for (const node of removedNodes)
						for (const image of imagesIn(node)) if (isShown(image)) shown.add(image.src)

					for (const node of addedNodes) for (const image of imagesIn(node)) mark(image)
				}
			})

			observer.observe(root, { childList: true, subtree: true })

			return observer
		}),
		observer => Effect.sync(() => observer.disconnect()),
	).pipe(Effect.andThen(Effect.never)),
)
