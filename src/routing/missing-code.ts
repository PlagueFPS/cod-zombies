import { Effect } from "effect"
import { Command } from "effect/ui"

/**
 * Whether any code failed to load since this document did. A new deploy removes the files an open tab
 * would load next, and a browser never asks again for one that failed. Only a new document can help.
 */
let isCodeMissing = false

/** Whether the reader is off to another document, which stops the code still loading for this one. */
let isLeaving = false

/** Vite reports every `import()` that fails, such as one that a hovered link started. */
export const watchForMissingCode = () => {
	window.addEventListener("vite:preloadError", () => {
		isCodeMissing = true
	})
	window.addEventListener("beforeunload", () => {
		isLeaving = true
	})
	// Back on this document, kept as it was.
	window.addEventListener("pageshow", () => {
		isLeaving = false
	})
}

/**
 * Whether the page a reader goes to should come as a new document. Offline it couldn't come at all,
 * and they would lose the site for the browser's own error page. A reload while they leave would keep
 * them here instead.
 */
export const needsNewDocument = () => isCodeMissing && !isLeaving && navigator.onLine

export const ReloadDocument = Command.make("ReloadDocument", {}, () =>
	Effect.sync(() => window.location.reload()),
)
