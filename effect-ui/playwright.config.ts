import { defineConfig, devices } from "@playwright/test"

const port = 5199

export default defineConfig({
	testDir: "./e2e",
	fullyParallel: true,
	reporter: "list",
	use: { baseURL: `http://127.0.0.1:${port}` },
	webServer: {
		command: `vp dev effect-ui --config effect-ui/vite.config.ts --host 127.0.0.1 --port ${port} --strictPort`,
		cwd: "..",
		url: `http://127.0.0.1:${port}/maps/terminus`,
		reuseExistingServer: true,
		timeout: 120_000,
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
})
