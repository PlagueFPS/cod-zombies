import { afterEach, vi } from "vite-plus/test"

Object.assign(process.env, {
	RESEND_API_KEY: "test-key",
	RESEND_AUDIENCE_ID: "test-audience",
	LINEAR_API_KEY: "test-linear-api-key",
	LINEAR_TEAM_ID: "test-linear-team-id",
})

// `isolate: false` reuses the worker, so timers, globals, and the DOM survive the file.
afterEach(() => {
	vi.useRealTimers()
	vi.unstubAllGlobals()

	if (typeof document !== "undefined") document.body.replaceChildren()
})
