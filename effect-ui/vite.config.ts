import { createHash } from "node:crypto"
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { cloudflare } from "@cloudflare/vite-plugin"
import { DevToolsVite } from "@effect/ui-devtools/node"
import tailwindcss from "@tailwindcss/vite"
import { Array as Arr, Record as Rec, String as Str } from "effect"
import { plugin as htmlServer } from "effect/ui/html/HtmlServerVite"
import { markdown } from "effect/ui/html/MarkdownVite"
import sharp, { type OutputInfo } from "sharp"
import { defineConfig, type Plugin } from "vite-plus"
import { CONTENT_IMAGE_WIDTHS } from "../src/types/generated/content-image-widths.gen"
import { GuideInlineIslands, GuideIslands } from "./src/guides/islands"
import {
	allTiles,
	levelSize,
	maxLevelOf,
	placeholderUrl,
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

/**
 * Originals of layer images, before any lossy pass, at the same path as the layer under
 * `public/layers`. They stay out of `public` so they never ship. Every tile quality is cut
 * from them, so a quality change never stacks one lossy encode on another.
 */
const sourcesDir = path.resolve(import.meta.dirname, "layer-sources")

/**
 * Encoded tiles, by source hash, size and quality, so a build cuts only the tiles of a source
 * that changed. Deleting it is always safe.
 */
const tileCacheDir = path.resolve(import.meta.dirname, "../node_modules/.cache/effect-ui-tiles")

/** Reads `file` from the tile cache, or encodes it and writes it there. */
const cached = async (file: string, encode: () => Promise<Buffer>): Promise<Buffer> => {
	const at = path.join(tileCacheDir, file)
	const hit = await readFile(at).catch(() => undefined)

	if (hit !== undefined) return hit
	const bytes = await encode()

	await mkdir(path.dirname(at), { recursive: true })
	await writeFile(at, bytes)

	return bytes
}

interface LayerImage {
	readonly width: number
	readonly height: number
	/**
	 * The tiles are cut from `source`: the original in `layer-sources` when there is one, else
	 * a `name@2x.webp` sibling, which adds sharper levels, or else the layer image itself.
	 */
	readonly tiles: TileSet & { readonly source: string }
}

/** Every `.webp` under `dir`, as a path with `/` separators. */
const webpFiles = async (dir: string): Promise<Set<string>> =>
	new Set(
		Arr.flatMap(await readdir(dir, { recursive: true }), file =>
			Str.endsWith(".webp")(file) ? [Arr.join(Str.split(path.sep)(file), "/")] : [],
		),
	)

/** Every layer image by URL. */
const readLayers = async (): Promise<Map<string, LayerImage>> => {
	const root = path.join(publicDir, "layers")

	const files = await webpFiles(root)
	// Most layers have no original yet, and a fresh clone has no folder at all.
	const originals = await webpFiles(sourcesDir).catch(() => new Set<string>())

	const layers = new Map<string, LayerImage>()

	for (const file of files) {
		if (Str.endsWith("@2x.webp")(file)) continue
		const { width, height } = await sharp(path.join(root, file)).metadata()
		const sharper = Str.replace(/\.webp$/, "@2x.webp")(file)

		const source = originals.has(file)
			? path.join(sourcesDir, file)
			: path.join(root, files.has(sharper) ? sharper : file)

		const bytes = await readFile(source)
		const version = Str.slice(0, 10)(createHash("sha256").update(bytes).digest("hex"))
		const maxLevel = maxLevelOf(width, (await sharp(bytes).metadata()).width)

		layers.set(`/layers/${file}`, { width, height, tiles: { source, version, maxLevel } })
	}

	return layers
}

const SIZES_ID = "virtual:map-layer-sizes"

// Numbers without leading zeros, the only spelling the build writes.
const TILE_PATH =
	/^\/map-tiles\/(\w+)(\/layers\/.+)\/(0|[1-9]\d*)\/(0|[1-9]\d*)-(0|[1-9]\d*)\.webp$/

const PLACEHOLDER_PATH = /^\/map-tiles\/(\w+)(\/layers\/.+)\/placeholder\.webp$/

// Tile URLs change whenever their source does, so a tile never needs revalidating.
const TILE_CACHE_CONTROL = "public, max-age=31536000, immutable"

/**
 * WebP quality of every tile. Cut from an 8192 px original, a 90 tile matched Activision's
 * lossless 256 px tile of the same spot by eye. The largest such 512 px tile is 63 KB.
 */
const TILE_QUALITY = 90

/** The width of the blurry stand-in the page shows until tiles arrive, under 1 KB. */
const PLACEHOLDER_WIDTH = 32

/**
 * Reads each layer image's size into `virtual:map-layer-sizes`, and cuts each sharper source
 * into the tiles `tiles.ts` describes. Dev serves a tile when it is first asked for. The
 * client build writes every tile.
 */
const mapLayers = (): Plugin => {
	let layers: Promise<Map<string, LayerImage>> | undefined
	const levels = new Map<string, Promise<{ data: Buffer; info: OutputInfo }>>()
	// Changing a layer image reloads the sizes module, which clears this.
	const getLayers = () => (layers ??= readLayers())

	const encodePlaceholder = (layer: LayerImage) =>
		cached(`${layer.tiles.version}/placeholder-${PLACEHOLDER_WIDTH}.webp`, () =>
			sharp(layer.tiles.source).resize(PLACEHOLDER_WIDTH).webp({ quality: 50 }).toBuffer(),
		)

	const encodeTile = (layer: LayerImage, level: number, col: number, row: number) =>
		cached(
			`${layer.tiles.version}/${layer.width}x${layer.height}-q${TILE_QUALITY}/${level}/${col}-${row}.webp`,
			() => cutTile(layer, level, col, row),
		)

	const cutTile = async (layer: LayerImage, level: number, col: number, row: number) => {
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
			// A read that fails mid-save is tried again on the next request.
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

				this.addWatchFile(tiles.source)
				sizes[url] = { width, height, tiles: { version: tiles.version, maxLevel: tiles.maxLevel } }
			}

			return `export default ${JSON.stringify(sizes)}`
		},
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const url = Str.split("?")(req.url ?? "")[0]
				const placeholder = PLACEHOLDER_PATH.exec(url)

				if (placeholder !== null) {
					const [, version, base = ""] = placeholder

					const servePlaceholder = async () => {
						const layer = (await getLayers()).get(`${base}.webp`)

						if (layer === undefined || layer.tiles.version !== version) {
							res.statusCode = 404
							res.end()

							return
						}

						res.setHeader("Content-Type", "image/webp")
						res.setHeader("Cache-Control", TILE_CACHE_CONTROL)
						res.end(await encodePlaceholder(layer))
					}

					servePlaceholder().catch(next)

					return
				}

				const match = TILE_PATH.exec(url)

				if (match === null) return next()
				const [, version, base = "", ...numbers] = match
				const [level = 0, col = 0, row = 0] = Arr.map(numbers, Number)

				const serve = async () => {
					const layer = (await getLayers()).get(`${base}.webp`)

					// Serve exactly the tiles the build writes.
					const exists =
						layer !== undefined &&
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
				this.emitFile({
					type: "asset",
					fileName: Str.slice(1)(placeholderUrl(url, layer.tiles.version)),
					source: await encodePlaceholder(layer),
				})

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

/**
 * Adds each guide image's source width, so it gets the smaller variant the build made of it. The
 * widths are generated from the files, so guides never write them.
 */
const contentImageWidths = new Map<string, number>(Rec.toEntries(CONTENT_IMAGE_WIDTHS))

/** Replaces each match of `pattern`, which has two groups, with `f` of them. */
const replaceEach =
	(pattern: RegExp, f: (first: string, second: string) => string) =>
	(source: string): string => {
		const [head, ...rest] = Str.split(pattern)(source)

		return Arr.join(
			[
				head,
				...Arr.map(
					Arr.chunksOf(rest, 3),
					([first, second = "", tail = ""]) => f(first, second) + tail,
				),
			],
			"",
		)
	}

const guideImageWidths = (): Plugin => ({
	name: "guide-image-widths",
	enforce: "pre",
	transform: (source, id) =>
		Str.endsWith(".md")(id)
			? replaceEach(/^(::Image\{src="([^"]+)")/m, (line, src) => {
					const width = contentImageWidths.get(src)

					return width === undefined ? line : `${line} width="${width}"`
				})(source)
			: undefined,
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
		// Swaps an edited component in place and keeps the page's state, in dev only.
		DevToolsVite.plugin(),
		tailwindcss(),
		mapLayers(),
		guideImageWidths(),
		markdown({ islands: GuideIslands, inlineIslands: GuideInlineIslands }),
		renderInWorkerd(htmlServer({ entry: "/src/entry.server.ts", serverOutDir: "dist/server" })),
		cloudflare({ viteEnvironment: { name: "ssr" } }),
	],
})
