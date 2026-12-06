import { readdir } from "node:fs/promises"
import path from "node:path"
import { cloudflare } from "@cloudflare/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import sharp from "sharp"
import { defineConfig, type Plugin } from "vite-plus"

const effectEntries = [
	"effect",
	"effect/Context",
	"effect/Effect",
	"effect/http",
	"effect/http/HttpMiddleware",
	"effect/http/HttpRouter",
	"effect/ui",
	"effect/ui/html",
	"effect/ui/html/HtmlServer",
	"effect/ui/html/HtmlServerHttp",
	"effect/ui/kit",
]

const publicDir = path.resolve(import.meta.dirname, "../public")

const mapLayerSizes = (): Plugin => {
	const id = "virtual:map-layer-sizes"

	return {
		name: "map-layer-sizes",
		resolveId: source => (source === id ? `\0${id}` : undefined),
		async load(resolved) {
			if (resolved !== `\0${id}`) return undefined
			const root = path.join(publicDir, "layers")

			const files = new Set(
				(await readdir(root, { recursive: true }))
					.filter(file => file.endsWith(".webp"))
					.map(file => file.split(path.sep).join("/")),
			)

			// A layer's `name@2x.webp` sibling, when present, is a sharper copy for high zoom.
			const sizes: Record<string, { width: number; height: number; sharper?: string }> = {}

			for (const file of files) {
				if (file.endsWith("@2x.webp")) continue
				const absolute = path.join(root, file)
				this.addWatchFile(absolute)
				const { width, height } = await sharp(absolute).metadata()
				const sharper = file.replace(/\.webp$/, "@2x.webp")

				sizes[`/layers/${file}`] = files.has(sharper)
					? { width, height, sharper: `/layers/${sharper}` }
					: { width, height }
			}

			return `export default ${JSON.stringify(sizes)}`
		},
	}
}

/**
 * Pages render in workerd through the Cloudflare plugin, in dev as in production.
 * HtmlServerVite's `configureServer` records the page template, then returns a hook that
 * adds a Node render middleware. Keep the first and drop the second, which would answer page
 * requests in Node before the Worker sees them. The plugin goes first, so the template is
 * recorded before the Cloudflare plugin imports the Worker entry at startup.
 */
const renderInWorkerd = (plugin: ReturnType<typeof htmlServer>): Plugin => ({
	...plugin,
	configureServer(server) {
		plugin.configureServer(server)
	},
})

export default defineConfig({
	root: import.meta.dirname,
	publicDir,
	resolve: { alias: { "@": path.resolve(import.meta.dirname, "../src") } },
	cacheDir: path.resolve(import.meta.dirname, "../node_modules/.vite-effect-ui"),
	// The Cloudflare plugin writes the client to `<outDir>/client`.
	build: { outDir: "dist" },
	// HtmlServerVite's `buildApp` builds the client, then the Worker, then prerenders into the
	// client output. The Cloudflare plugin's default `buildApp` would build both again and empty
	// the client output, deleting the pages. Its post hook skips what is already built.
	builder: { buildApp: async () => {} },
	// Discovered lazily, these reload the Worker mid-startup and break its first import.
	environments: { ssr: { optimizeDeps: { include: effectEntries } } },
	// The browser loads Effect's ESM as it is. Pre-bundled, its import URLs went stale
	// and every reload got 504 Outdated Optimize Dep.
	optimizeDeps: { noDiscovery: true, include: [] },
	plugins: [
		tailwindcss(),
		mapLayerSizes(),
		renderInWorkerd(htmlServer({ entry: "/src/entry.server.ts", serverOutDir: "dist/server" })),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
	],
})
