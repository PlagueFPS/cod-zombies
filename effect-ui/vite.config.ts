import { createHash } from "node:crypto"
import { readFile, readdir } from "node:fs/promises"
import path from "node:path"
import { cloudflare } from "@cloudflare/vite-plugin"
import tailwindcss from "@tailwindcss/vite"
import { Array as Arr, String as Str } from "effect"
import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import sharp, { type OutputInfo } from "sharp"
import { defineConfig, type Plugin } from "vite-plus"
import {
	allTiles,
	levelSize,
	maxLevelOf,
	tileCount,
	tileRect,
	tileUrl,
	type TileSet,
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
	/** A `name@2x.webp` sibling, the sharper source the tiles are cut from. */
	readonly tiles?: TileSet & { readonly source: string }
}

type TiledLayer = LayerImage & { readonly tiles: TileSet & { readonly source: string } }

/** Every layer image by URL. */
const readLayers = async (): Promise<Map<string, LayerImage>> => {
	const root = path.join(publicDir, "layers")

	const files = new Set(
		Arr.flatMap(await readdir(root, { recursive: true }), file =>
			Str.endsWith(".webp")(file) ? [Arr.join(Str.split(path.sep)(file), "/")] : [],
		),
	)

	const layers = new Map<string, LayerImage>()

	for (const file of files) {
		if (Str.endsWith("@2x.webp")(file)) continue
		const { width, height } = await sharp(path.join(root, file)).metadata()
		const sourceFile = Str.replace(/\.webp$/, "@2x.webp")(file)

		if (!files.has(sourceFile)) {
			layers.set(`/layers/${file}`, { width, height })
			continue
		}

		const source = path.join(root, sourceFile)
		const bytes = await readFile(source)
		const version = Str.slice(0, 10)(createHash("sha256").update(bytes).digest("hex"))
		const maxLevel = maxLevelOf(width, (await sharp(bytes).metadata()).width)

		// A source no larger than twice the base has no level to cut.
		layers.set(
			`/layers/${file}`,
			maxLevel === 0 ? { width, height } : { width, height, tiles: { source, version, maxLevel } },
		)
	}

	return layers
}

const isTiled = (layer: LayerImage | undefined): layer is TiledLayer => layer?.tiles !== undefined

const SIZES_ID = "virtual:map-layer-sizes"

// Numbers without leading zeros, the only spelling the build writes.
const TILE_PATH = /^\/map-tiles\/(\w+)(\/layers\/.+)\/([1-9]\d*)\/(0|[1-9]\d*)-(0|[1-9]\d*)\.webp$/

// Tile URLs change whenever their source does, so a tile never needs revalidating.
const TILE_CACHE_CONTROL = "public, max-age=31536000, immutable"

/**
 * WebP quality of the tiles. Cutting a lossy WebP means decoding and encoding it again.
 * At 90 the tiles of Astra Malorum total about the size of their source files and stay
 * within 45 to 50 dB PSNR of them. Lossless tiles are exact but about 5 times larger.
 */
const TILE_QUALITY = 90

/**
 * Reads each layer image's size into `virtual:map-layer-sizes`, and cuts each sharper source
 * into the tiles `tiles.ts` describes. Dev serves a tile when it is first asked for. The
 * client build writes every tile.
 */
const mapLayers = (): Plugin => {
	let layers: Promise<Map<string, LayerImage>> | undefined
	const levels = new Map<string, Promise<{ data: Buffer; info: OutputInfo }>>()

	const getLayers = () => {
		if (layers === undefined) {
			const pending = readLayers()
			layers = pending
			// A read that fails mid-save in dev is tried again on the next request.
			pending.catch(() => {
				if (layers === pending) layers = undefined
			})
		}

		return layers
	}

	const encodeTile = async (layer: TiledLayer, level: number, col: number, row: number) => {
		// The version is a hash of the source, so a replaced source never serves old pixels.
		const key = `${layer.tiles.version}#${layer.width}x${layer.height}#${level}`

		let pixels = levels.get(key)

		if (pixels === undefined) {
			const read = sharp(layer.tiles.source)
				.resize(levelSize(layer.width, level), levelSize(layer.height, level))
				.raw()
				.toBuffer({ resolveWithObject: true })

			pixels = read
			levels.set(key, read)
			read.catch(() => {
				if (levels.get(key) === read) levels.delete(key)
			})
		}

		const { data, info } = await pixels

		return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
			.extract(tileRect(info.width, info.height, col, row))
			.webp({ quality: TILE_QUALITY })
			.toBuffer()
	}

	return {
		name: "map-layers",
		resolveId: source => (source === SIZES_ID ? `\0${SIZES_ID}` : undefined),
		async load(resolved) {
			if (resolved !== `\0${SIZES_ID}`) return undefined
			layers = undefined
			const sizes: Record<string, { width: number; height: number; tiles?: TileSet }> = {}

			for (const [url, { width, height, tiles }] of await getLayers()) {
				this.addWatchFile(path.join(publicDir, url))

				if (tiles === undefined) {
					sizes[url] = { width, height }
					continue
				}

				this.addWatchFile(tiles.source)
				sizes[url] = { width, height, tiles: { version: tiles.version, maxLevel: tiles.maxLevel } }
			}

			return `export default ${JSON.stringify(sizes)}`
		},
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const match = TILE_PATH.exec(Str.split("?")(req.url ?? "")[0])

				if (match === null) return next()
				const [, version, base = "", ...numbers] = match
				const [level = 0, col = 0, row = 0] = Arr.map(numbers, Number)

				const serve = async () => {
					const layer = (await getLayers()).get(`${base}.webp`)

					// Serve exactly the tiles the build writes.
					const exists =
						isTiled(layer) &&
						layer.tiles.version === version &&
						level <= layer.tiles.maxLevel &&
						col < tileCount(levelSize(layer.width, level)) &&
						row < tileCount(levelSize(layer.height, level))

					if (!exists) {
						res.statusCode = 404
						res.end()

						return
					}

					const bytes = await encodeTile(layer, level, col, row)
					res.setHeader("Content-Type", "image/webp")
					res.setHeader("Cache-Control", TILE_CACHE_CONTROL)
					res.end(bytes)
				}

				serve().catch(next)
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

			for (const [url, layer] of await getLayers()) {
				if (!isTiled(layer)) continue

				for (const { level, col, row } of allTiles(layer, layer.tiles.maxLevel))
					this.emitFile({
						type: "asset",
						fileName: Str.slice(1)(tileUrl(url, layer.tiles.version, level, col, row)),
						source: await encodeTile(layer, level, col, row),
					})

				// Each level's raw pixels are tens of MB. Only one layer's need to stay.
				levels.clear()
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
		mapLayers(),
		renderInWorkerd(htmlServer({ entry: "/src/entry.server.ts", serverOutDir: "dist/server" })),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
	],
})
