import { Effect, Stream } from "effect"
import { Subscription } from "effect/ui"

/** The link a press should follow right away, or `null` to leave the press to the browser. */
const linkOf = (event: MouseEvent): HTMLAnchorElement | null => {
	const plain =
		event.button === 0 && !event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey

	if (!plain || event.defaultPrevented || !(event.target instanceof Element)) return null
	const link = event.target.closest<HTMLAnchorElement>("a[data-press-nav]")

	return link === null || link.target !== "" || link.origin !== location.origin ? null : link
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
 * Follows a link marked `data-press-nav` as the mouse button goes down, about a tenth of a second
 * before the click. The marked ones lead to another page. A link in a dialog, which closes on its
 * click, or in a guide's text, which a drag may select, stays with the browser. The router handles
 * the press as any click on the link. Touch and keyboard are left to the browser, whose
 * `mousedown` for a tap comes right before its click.
 */
export const pressNavigation = Subscription.make(
	"pressNavigation",
	watchPresses.pipe(Effect.scoped, Stream.fromEffect),
)
