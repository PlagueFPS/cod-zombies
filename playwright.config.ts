import { defineConfig, devices } from "@playwright/test"
import { Predicate, String as Str } from "effect"

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4173)

const host = "127.0.0.1"

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://${host}:${port}`

const ci = Predicate.isNotNullish(process.env.CI) && Predicate.isTruthy(process.env.CI)

/** CI builds while it installs the browser, so by now the site is built. */
const isBuilt = process.env.PLAYWRIGHT_PREBUILT === "true"

const preview = `bun run preview -- --host ${host} --port ${port} --strictPort`

const testEnv = {
	NEWSLETTER_TOKEN_SECRET: Str.repeat(32)("01"),
	LINEAR_API_KEY: "playwright-linear-api-key",
	LINEAR_TEAM_ID: "playwright-linear-team-id",
	E2E_MOCK_EMAIL: "success",
	RESEND_API_KEY: "playwright-resend-api-key",
	RESEND_AUDIENCE_ID: "playwright-resend-audience-id",
}

export default defineConfig({
	testDir: "./tests/e2e",
	fullyParallel: true,
	forbidOnly: ci,
	retries: ci ? 2 : 0,
	// One per core of a GitHub runner. The built site needs little from the server.
	...(ci && { workers: 4 }),
	reporter: ci ? "github" : "list",
	use: {
		baseURL,
		trace: "on-first-retry",
	},
	webServer: {
		// The production build, as deployed. It carries `E2E_MOCK_EMAIL`, which `vp preview` reads only from there.
		command: isBuilt ? preview : `bun run build && ${preview}`,
		env: testEnv,
		reuseExistingServer: !ci,
		timeout: 180_000,
		url: baseURL,
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
		{
			name: "webkit",
			use: { ...devices["Desktop Safari"] },
			// WebKit plays the carousel's transitions slowly. Its longest test takes about 28s with four
			// workers on four cores, against 7s in Chromium.
			timeout: 60_000,
			// With every core busy it draws a frame or two a second, so a glide outlasts the default 5s.
			expect: { timeout: 20_000 },
		},
		{
			name: "firefox",
			use: { ...devices["Desktop Firefox"] },
		},
	],
})
