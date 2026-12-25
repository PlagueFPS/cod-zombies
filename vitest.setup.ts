import { afterEach, vi } from "vite-plus/test"

Object.assign(process.env, {
	RESEND_API_KEY: "test-key",
	RESEND_AUDIENCE_ID: "test-audience",
	LINEAR_API_KEY: "test-linear-api-key",
	LINEAR_TEAM_ID: "test-linear-team-id",
})

// `isolate: false` reuses the worker, so timers and globals survive the file.
afterEach(() => {
	vi.useRealTimers()
	vi.unstubAllGlobals()
})
