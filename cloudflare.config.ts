import { bindings, defineConfig, type WorkerConfig } from "cf/config"

const LINEAR_TEAM_ID = "22b4c02d-1821-46b8-894c-f16e3e66ba9e"

const worker = {
	name: "cod-zombies",
	compatibilityDate: "2026-09-08",
	entrypoint: "./src/worker.ts",
	previewUrls: true,
	cache: { enabled: true },
	observability: {
		enabled: false,
		headSamplingRate: 1,
		logs: { enabled: true, headSamplingRate: 1, persist: true, invocationLogs: true },
		traces: { enabled: true, persist: true, headSamplingRate: 1 },
	},
	assets: {
		// Serves the prerendered `foo.html` at `/foo`, the URL that the sitemap, canonicals, and links
		// use, and redirects `/foo/` to it.
		htmlHandling: "drop-trailing-slash",
		// Static files ignore the query string and cookies, so list pages need the Worker to filter,
		// and maps to draw a closed sidebar or another layer. The map pictures stay static.
		runWorkerFirst: [
			"/main-quests",
			"/main-quests/",
			"/side-quests",
			"/side-quests/",
			"/relics",
			"/relics/",
			"/bestiary",
			"/bestiary/",
			"/maps",
			"/maps/*",
			"!/maps/*.*",
		],
	},
} satisfies Partial<WorkerConfig>

export default defineConfig(ctx => ({
	worker: {
		...worker,
		// Previews do not inherit production bindings, and their secrets come from the Preview
		// base config (`npx wrangler preview base-config secret put`), so they declare only the var.
		env: ctx.isPreview
			? { ASSETS: bindings.assets(), LINEAR_TEAM_ID: bindings.text(LINEAR_TEAM_ID) }
			: {
					ASSETS: bindings.assets(),
					LINEAR_TEAM_ID: bindings.text(LINEAR_TEAM_ID),
					RESEND_API_KEY: bindings.secret(),
					RESEND_AUDIENCE_ID: bindings.secret(),
					LINEAR_API_KEY: bindings.secret(),
					NEWSLETTER_TOKEN_SECRET: bindings.secret(),
				},
	},
}))
