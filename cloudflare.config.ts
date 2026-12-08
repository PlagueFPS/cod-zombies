import { bindings, defineConfig, type WorkerConfig } from "cf/config"

const LINEAR_TEAM_ID = "22b4c02d-1821-46b8-894c-f16e3e66ba9e"

const worker = {
	name: "cod-zombies",
	compatibilityDate: "2026-09-08",
	entrypoint: "@tanstack/react-start/server-entry",
	previewUrls: true,
	cache: { enabled: true },
	observability: {
		enabled: false,
		headSamplingRate: 1,
		logs: { enabled: true, headSamplingRate: 1, persist: true, invocationLogs: true },
		traces: { enabled: true, persist: true, headSamplingRate: 1 },
	},
	assets: {
		// Prerendered pages are `foo/index.html`. Serve them at `/foo`, the URL that the sitemap,
		// canonicals, and links use, and redirect `/foo/` to it.
		htmlHandling: "drop-trailing-slash",
		// Static files ignore the query string, so list pages need the Worker to filter.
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
			"/maps/",
		],
	},
} satisfies Partial<WorkerConfig>

export default defineConfig(ctx => ({
	worker: {
		...worker,
		// Previews do not inherit production bindings, and their secrets come from the Preview
		// base config (`npx wrangler preview base-config secret put`), so they declare only the var.
		env: ctx.isPreview
			? { LINEAR_TEAM_ID: bindings.text(LINEAR_TEAM_ID) }
			: {
					LINEAR_TEAM_ID: bindings.text(LINEAR_TEAM_ID),
					RESEND_API_KEY: bindings.secret(),
					RESEND_AUDIENCE_ID: bindings.secret(),
					LINEAR_API_KEY: bindings.secret(),
					NEWSLETTER_TOKEN_SECRET: bindings.secret(),
				},
	},
}))
