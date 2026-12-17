import { createHash } from "node:crypto"
import { runMain } from "@effect/platform-bun/BunRuntime"
import { layer as BunServicesLayer } from "@effect/platform-bun/BunServices"
import {
	Array as Arr,
	Effect,
	FileSystem,
	Path,
	Record as Rec,
	Schema,
	String as Str,
} from "effect"
import sharp from "sharp"
import { levelSize, placeholderUrl, tilesIn, tileUrl, type TileSet } from "@/map/tiles"

/**
 * Cuts the map layers' originals into the tiles the map pages load, under `public/map-tiles`, and
 * writes `src/data/map-tiles.gen.json`. The tiles are committed, so a build or a fresh clone never
 * needs the originals, which are too large for Git.
 *
 * `bun scripts/generate-map-tiles.ts [folder]` reads `<map>/<layer>.webp` files from the folder,
 * `layer-sources` by default. Only a layer whose original changed is cut again, and a layer with
 * no original in the folder keeps the tiles it has.
 */

/**
 * The width of level 0, which fills most screens when a map opens whole. Each level doubles it, up
 * to the size of the original.
 */
const BASE_WIDTH = 1024

/**
 * Cut from an 8192 px original, a quality 90 tile matched Activision's lossless tile of the same
 * spot by eye.
 */
const TILE_QUALITY = 90

const PLACEHOLDER_WIDTH = 32

class TileEncodeError extends Schema.TaggedError<
	TileEncodeError,
	{ readonly brand: unique symbol }
>()("TileEncodeError", { cause: Schema.Defect() }) {}

const encode = <A>(run: () => Promise<A>) =>
	Effect.tryPromise({ try: run, catch: cause => TileEncodeError.make({ cause }) })

const Manifest = Schema.Record(
	Schema.String,
	Schema.Struct({
		version: Schema.String,
		width: Schema.Int,
		height: Schema.Int,
		maxLevel: Schema.Int,
	}),
)

const ManifestJson = Schema.fromJsonString(Manifest)

export const generateMapTiles = Effect.fn("generateMapTiles")(function* (
	cwd: string,
	sources: string,
) {
	const fs = yield* FileSystem.FileSystem
	const path = yield* Path.Path
	const manifestFile = path.join(cwd, "src/data/map-tiles.gen.json")
	const tilesDir = path.join(cwd, "public/map-tiles")

	const before = yield* fs
		.readFileString(manifestFile)
		.pipe(Effect.flatMap(Schema.decodeEffect(ManifestJson)))

	const write = Effect.fnUntraced(function* (url: string, bytes: Uint8Array) {
		const file = path.join(cwd, "public", url)
		yield* fs.makeDirectory(path.dirname(file), { recursive: true })
		yield* fs.writeFile(file, bytes)

		return bytes.length
	})

	const cut = Effect.fn("cutLayer")(function* (file: string) {
		const layer = Str.replace(/\.webp$/, "")(file)
		const original = yield* fs.readFile(path.join(sources, file))
		const version = Str.slice(0, 10)(createHash("sha256").update(original).digest("hex"))
		const current = before[layer]

		if (current?.version === version) return [layer, current] as const
		const image = yield* encode(() => sharp(original).metadata())

		const set: TileSet = {
			version,
			width: BASE_WIDTH,
			height: Math.round((image.height / image.width) * BASE_WIDTH),
			maxLevel: Math.max(0, Math.floor(Math.log2(image.width / BASE_WIDTH))),
		}

		yield* fs.remove(path.join(tilesDir, layer), { recursive: true, force: true })

		const placeholder = yield* encode(() =>
			sharp(original).resize(PLACEHOLDER_WIDTH).webp({ quality: 50 }).toBuffer(),
		)

		yield* write(placeholderUrl(layer, version), placeholder)

		const sizes = yield* Effect.forEach(
			Arr.range(0, set.maxLevel),
			Effect.fnUntraced(function* (level) {
				const { width, height } = levelSize(set, level)

				const { data, info } = yield* encode(() =>
					sharp(original)
						.resize(width, height, { fit: "fill" })
						.removeAlpha()
						.raw()
						.toBuffer({ resolveWithObject: true }),
				)

				return yield* Effect.forEach(
					tilesIn(set, level),
					tile =>
						encode(() =>
							sharp(data, { raw: { width, height, channels: info.channels } })
								.extract(tile.rect)
								.webp({ quality: TILE_QUALITY, effort: 6 })
								.toBuffer(),
						).pipe(Effect.flatMap(bytes => write(tileUrl(layer, version, tile), bytes))),
					{ concurrency: 8 },
				)
			}),
			{ concurrency: 1 },
		)

		const kilobytes = Arr.map(sizes, level =>
			Math.round(Arr.reduce(level, 0, (sum, size) => sum + size) / 1000),
		)

		yield* Effect.log(`${layer}: ${Arr.join(Arr.map(kilobytes, String), " + ")} KB`)

		return [layer, set] as const
	})

	const files = yield* fs.glob("*/*.webp", { root: sources })

	const layers = yield* Effect.forEach(Arr.sort(files, Str.Order), cut, {
		concurrency: 1,
	})

	const manifest = { ...before, ...Rec.fromEntries(layers) }

	const sorted = Rec.fromEntries(
		Arr.sortWith(Rec.toEntries(manifest), ([layer]) => layer, Str.Order),
	)

	// oxlint-disable-next-line effecttsgo/global-json-in-effect -- The schema's encoder can't indent, and this record always encodes.
	yield* fs.writeFileString(manifestFile, `${JSON.stringify(sorted, null, "\t")}\n`)

	yield* Effect.log(`Wrote ${layers.length} of ${Rec.size(manifest)} layers to ${manifestFile}`)
})

if (import.meta.main) {
	generateMapTiles(process.cwd(), process.argv[2] ?? "layer-sources").pipe(
		Effect.provide(BunServicesLayer),
		runMain,
	)
}
