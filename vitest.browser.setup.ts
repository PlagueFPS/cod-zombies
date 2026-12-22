import { afterEach, vi } from "vite-plus/test"

// `isolate: false` reuses the page, so timers, globals, and the DOM survive the file.
afterEach(() => {
	vi.useRealTimers()
	vi.unstubAllGlobals()
	document.body.replaceChildren()
})
