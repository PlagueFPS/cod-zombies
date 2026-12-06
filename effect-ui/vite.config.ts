import { createHash } from "node:crypto"
import { readFile, readdir } from "node:fs/promises"
import path from "node:path"
import { cloudflare } from "@cloudflare/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import sharp, { type OutputInfo } from "sharp"
import { defineConfig, type Plugin } from "vite-plus"
import {
	allTiles,
	levelSize,
	maxLevelOf,
	tileRect,
	tileUrl,
	type SharperSource,
} from "./src/map/tiles"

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

interface LayerImage {
	readonly width: number
	readonly height: number
	readonly sharper?: SharperSource
}

/** Every layer image by URL. A `name@2x.webp` sibling is its sharper source for high zoom. */
const readLayers = async (): Promise<Map<string, LayerImage>> => {
	const root = path.join(publicDir, "layers")

	const files = new Set(
		(await readdir(root, { recursive: true })).flatMap(file =>
			file.endsWith(".webp") ? [file.split(path.sep).join("/")] : [],
		),
	)

	const layers = new Map<string, LayerImage>()

	for (const file of files) {
		if (file.endsWith("@2x.webp")) continue
		const { width, height } = await sharp(path.join(root, file)).metadata()
		const sharperFile = file.replace(/\.webp$/, "@2x.webp")

		if (!files.has(sharperFile)) {
			layers.set(`/layers/${file}`, { width, height })
			continue
		}

		const sharperPath = path.join(root, sharperFile)
		const sharper = await sharp(sharperPath).metadata()

		const version = createHash("sha256")
			.update(await readFile(sharperPath))
			.digest("hex")
			.slice(0, 10)

		layers.set(`/layers/${file}`, {
			width,
			height,
			sharper: {
				src: `/layers/${sharperFile}`,
				version,
				width: sharper.width,
				height: sharper.height,
			},
		})
	}

	return layers
}

const mapLayerSizes = (): Plugin => {
	const id = "virtual:map-layer-sizes"

	return {
		name: "map-layer-sizes",
		resolveId: source => (source === id ? `\0${id}` : undefined),
		async load(resolved) {
			if (resolved !== `\0${id}`) return undefined
			const layers = await readLayers()

			for (const [url, layer] of layers) {
				this.addWatchFile(path.join(publicDir, url))

				if (layer.sharper) this.addWatchFile(path.join(publicDir, layer.sharper.src))
			}

			return `export default ${JSON.stringify(Object.fromEntries(layers))}`
		},
	}
}

const TILE_PATH = /^\/map-tiles\/(\w+)(\/layers\/.+)\/(\d+)\/(\d+)-(\d+)\.webp$/

// Tile URLs change whenever their source does, so a tile never needs revalidating.
const TILE_CACHE_CONTROL = "public, max-age=31536000, immutable"

/**
 * WebP quality of the tiles. Cutting a lossy WebP means decoding and encoding it again.
 * At 90 the tiles of Astra Malorum total about the size of their source files and stay
 * within 45 to 50 dB PSNR of them. Lossless tiles are exact but about 5 times larger.
 */
const TILE_QUALITY = 90

/**
 * Cuts each sharper source into the tiles `tiles.ts` describes. Dev serves a tile when it
 * is first asked for. The client build writes every tile.
 */
const mapLayerTiles = (): Plugin => {
	const levels = new Map<string, Promise<{ data: Buffer; info: OutputInfo }>>()

	const levelPixels = (layer: LayerImage & { sharper: SharperSource }, level: number) => {
		// The version keys the cache, so a replaced source never serves the old pixels.
		const key = `${layer.sharper.src}@${layer.sharper.version}#${level}`
		const cached = levels.get(key)

		if (cached) return cached

		const pixels = sharp(path.join(publicDir, layer.sharper.src))
			.resize(levelSize(layer.width, level), levelSize(layer.height, level))
			.raw()
			.toBuffer({ resolveWithObject: true })

		levels.set(key, pixels)

		return pixels
	}

	const encodeTile = async (
		layer: LayerImage & { sharper: SharperSource },
		level: number,
		col: number,
		row: number,
	) => {
		const { data, info } = await levelPixels(layer, level)
		const rect = tileRect(info.width, info.height, col, row)

		return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
			.extract(rect)
			.webp({ quality: TILE_QUALITY })
			.toBuffer()
	}

	const withSharper = (layer: LayerImage | undefined) =>
		layer?.sharper ? { ...layer, sharper: layer.sharper } : undefined

	return {
		name: "map-layer-tiles",
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const match = TILE_PATH.exec(req.url?.split("?")[0] ?? "")

				if (!match) return next()
				const [, version, base = "", level, col, row] = match

				readLayers()
					.then(layers => {
						const layer = withSharper(layers.get(`${base}.webp`))

						// Serve exactly the tiles the build writes.
						const exists =
							layer !== undefined &&
							layer.sharper.version === version &&
							allTiles(layer, layer.sharper).some(
								tile =>
									tile.level === Number(level) &&
									tile.col === Number(col) &&
									tile.row === Number(row),
							)

						if (!exists || layer === undefined) {
							res.statusCode = 404
							res.end()

							return
						}

						return encodeTile(layer, Number(level), Number(col), Number(row)).then(tile => {
							res.setHeader("Content-Type", "image/webp")
							res.setHeader("Cache-Control", TILE_CACHE_CONTROL)
							res.end(tile)
						})
					})
					.catch(next)
			})
		},
		async generateBundle() {
			if (this.environment.name !== "client") return

			// Workers Static Assets reads `_headers` from the client output.
			this.emitFile({
				type: "asset",
				fileName: "_headers",
				source: `/map-tiles/*\n  Cache-Control: ${TILE_CACHE_CONTROL}\n`,
			})

			for (const [url, image] of await readLayers()) {
				const layer = withSharper(image)

				if (!layer) continue

				for (const { level, col, row } of allTiles(layer, layer.sharper))
					this.emitFile({
						type: "asset",
						fileName: tileUrl(url, layer.sharper.version, level, col, row).slice(1),
						source: await encodeTile(layer, level, col, row),
					})
			}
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
		mapLayerTiles(),
		renderInWorkerd(htmlServer({ entry: "/src/entry.server.ts", serverOutDir: "dist/server" })),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
	],
})
