import { Effect, Stream } from "effect"
import { Subscription } from "effect/ui"

/** The link a press should follow right away, or `null` to leave the press to the browser. */
const linkOf = (event: MouseEvent): HTMLAnchorElement | null => {
	const plain =
		event.button === 0 && !event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey

	if (!plain || event.defaultPrevented || !(event.target instanceof Element)) return null
	const link = event.target.closest("a")

	if (link === null || link.target !== "" || link.origin !== location.origin) return null

	// A dialog closes itself on the click of its links, and a hash link only scrolls.
	if (link.closest("dialog, [role=dialog], [role=menu]") !== null || link.hash !== "") return null

	return link
}

const watchPresses = Effect.gen(function* () {
	const { signal } = yield* Effect.acquireRelease(
		Effect.sync(() => new AbortController()),
		controller => Effect.sync(() => controller.abort()),
	)

	let pressed: HTMLAnchorElement | null = null

	document.addEventListener(
		"mousedown",
		event => {
			pressed = linkOf(event)
			pressed?.click()
		},
		{ signal },
	)

	// The press has followed the link already, so its own click does nothing.
	document.addEventListener(
		"click",
		event => {
			if (!event.isTrusted || pressed === null || event.detail === 0) return

			if (event.target instanceof Node && pressed.contains(event.target)) {
				event.preventDefault()
				event.stopPropagation()
			}

			pressed = null
		},
		{ capture: true, signal },
	)

	return yield* Effect.never
})

/**
 * Follows a link as the mouse button goes down, about a tenth of a second before the click. The
 * router handles it as any click on the link. Touch and keyboard are left to the browser, whose
 * `mousedown` for a tap comes right before its click.
 */
export const pressNavigation = Subscription.make(
	"pressNavigation",
	Stream.fromEffect(Effect.scoped(watchPresses)),
)
