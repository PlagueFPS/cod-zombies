import { Effect } from "effect"
import { Mount } from "effect/ui"

const FADING = "img[data-fade]"

/**
 * Files shown this session. They are in the browser's cache, so they appear without a fade. Kept by
 * `currentSrc`, as each size of an image is a file of its own.
 */
const shown = new Set<string>()

const isShown = ({ complete, naturalWidth }: HTMLImageElement) => complete && naturalWidth > 0

const imagesIn = (node: Node): Iterable<HTMLImageElement> =>
	node instanceof HTMLImageElement
		? node.matches(FADING)
			? [node]
			: []
		: node instanceof Element
			? node.querySelectorAll<HTMLImageElement>(FADING)
			: []

/**
 * Marks an image that had loaded before it was added to the page, which needs no fade. Its figure
 * takes the same mark, for its spinner and placeholder.
 */
const mark = (image: HTMLImageElement) => {
	if (image.complete) image.dataset["load"] ??= isShown(image) ? "cached" : "failed"

	const state = image.dataset["load"]
	const figure = image.closest("figure")

	if (state === undefined) figure?.removeAttribute("data-load")
	else figure?.setAttribute("data-load", state)
}

/**
 * Marks an image that loaded after it was added, but whose file was shown before, over the mark
 * `index.html` has just made. Not sooner, as a browser may not say which file it picked until then.
 */
const markCached = ({ target }: Event) => {
	if (
		target instanceof HTMLImageElement &&
		target.matches(FADING) &&
		shown.has(target.currentSrc)
	) {
		target.dataset["load"] = "cached"
		target.closest("figure")?.setAttribute("data-load", "cached")
	}
}

export const WatchImages = Mount.make("WatchImages", {}, (root: HTMLElement) =>
	Effect.acquireRelease(
		Effect.sync(() => {
			for (const image of imagesIn(root)) mark(image)

			const observer = new MutationObserver(records => {
				for (const { addedNodes, removedNodes } of records) {
					for (const node of removedNodes)
						for (const image of imagesIn(node)) if (isShown(image)) shown.add(image.currentSrc)

					for (const node of addedNodes) for (const image of imagesIn(node)) mark(image)
				}
			})

			observer.observe(root, { childList: true, subtree: true })
			root.addEventListener("load", markCached, true)

			return observer
		}),
		observer =>
			Effect.sync(() => {
				observer.disconnect()
				root.removeEventListener("load", markCached, true)
			}),
	).pipe(Effect.andThen(Effect.never)),
)
