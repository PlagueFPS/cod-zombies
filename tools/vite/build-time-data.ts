import { type Plugin, runnerImport } from "vite-plus"

/**
 * Runs each `*.build.ts` module while building and ships only its default export, as JSON. The
 * large modules it reads stay out of the app.
 */
export const buildTimeData = (): Plugin => ({
	name: "build-time-data",
	load: {
		filter: { id: /\.build\.ts$/ },
		async handler(id) {
			const { module, dependencies } = await runnerImport<{ readonly default: unknown }>(id, {
				configFile: false,
				resolve: { tsconfigPaths: true },
			})

			for (const dependency of dependencies) this.addWatchFile(dependency)

			return `export default ${JSON.stringify(module.default)}`
		},
	},
})
