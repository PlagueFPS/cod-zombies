/**
 * Builds the layer images that the game splits across several tac maps.
 *
 * Some areas only show on a tac map of their own, drawn in the same frame as a layer they belong
 * to. This merges each one into its layer, in `layer-sources`, losslessly. Then it writes the
 * `public/layers` image of every layer it merged or that the map configs added, from its source.
 *
 * The parts live in `layer-sources/<map>/parts`, which git ignores like the rest of the folder.
 *
 *     bun effect-ui/scripts/compose-layers.ts
 */
import { BunRuntime, BunServices } from "@effect/platform-bun"
import { Array as Arr, Effect, Path } from "effect"
import sharp from "sharp"

/** The size of every public layer image, which the live site shows whole. */
const PUBLIC_SIZE = 2048

interface Merge {
	/** The layer's source, under `layer-sources`. */
	readonly out: string
	readonly base: string
	readonly over: string
	/**
	 * Pixels to move the part up. The Serpent Mound sits on an Underground corridor where both
	 * are drawn, so it moves clear of it.
	 */
	readonly up: number
}

const MERGES: ReadonlyArray<Merge> = [
	{
		out: "shattered-veil/shattered-veil-underground-layer.webp",
		base: "shattered-veil/parts/underground.webp",
		over: "shattered-veil/parts/serpent-mound.webp",
		up: 48,
	},
	// The lift sits in the hole at the center of both vaults.
	...Arr.map([1, 2], (vault): Merge => ({
		out: `reckoning/t3-dark-aether-elements-vault-${vault}.webp`,
		base: `reckoning/parts/t3-dark-aether-elements-vault-${vault}.webp`,
		over: "reckoning/parts/t3-lift.webp",
		up: 0,
	})),
]

/** Layers whose public image this writes: every merged one, and the ones the configs added. */
const PUBLISHED = [
	...Arr.map(MERGES, merge => merge.out),
	"terminus/terminus-layer.webp",
	"terminus/terminus-underground-layer.webp",
	"citadelle-des-morts/citadelle-des-morts-layer.webp",
	"citadelle-des-morts/citadelle-des-morts-underground-layer.webp",
	"the-tomb/the-tomb-layer.webp",
	"the-tomb/the-tomb-dark-aether-nexus-layer.webp",
	"shattered-veil/shattered-veil-layer.webp",
	"shattered-veil/shattered-veil-boss-layer.webp",
]

/** How far the fade at the piece's edge reaches, in pixels. */
const FADE = 3

const luminance = (pixels: Buffer, at: number) =>
	(pixels[at * 3] ?? 0) * 0.3 + (pixels[at * 3 + 1] ?? 0) * 0.59 + (pixels[at * 3 + 2] ?? 0) * 0.11

/**
 * How much of the part shows at each pixel: all of it where it draws something brighter than
 * the base, which shares its frame, and none of its backdrop. Plus the box around what it draws.
 */
const drawnBy = (base: Buffer, part: Buffer, size: number) => {
	const alpha = Buffer.alloc(size * size)
	let [left, top, right, bottom] = [size, size, 0, 0]

	for (let at = 0; at < size * size; at++) {
		alpha[at] = Math.max(0, Math.min(255, (luminance(part, at) - luminance(base, at) - 4) * 32))

		if (alpha[at] === 0) continue

		const [x, y] = [at % size, Math.floor(at / size)]

		left = Math.min(left, x)
		right = Math.max(right, x)
		top = Math.min(top, y)
		bottom = Math.max(bottom, y)
	}

	// Room for the fade.
	;[left, top] = [Math.max(0, left - FADE * 3), Math.max(0, top - FADE * 3)]
	;[right, bottom] = [Math.min(size - 1, right + FADE * 3), Math.min(size - 1, bottom + FADE * 3)]

	return { alpha, box: { left, top, width: right - left + 1, height: bottom - top + 1 } }
}

const merge = Effect.fn("merge")(function* (sources: string, { out, base, over, up }: Merge) {
	const path = yield* Path.Path

	const read = (file: string) =>
		sharp(path.join(sources, file)).removeAlpha().raw().toBuffer({ resolveWithObject: true })

	const [{ data: basePixels, info }, { data: partPixels }] = yield* Effect.promise(() =>
		Promise.all([read(base), read(over)]),
	)

	const raw = { raw: { width: info.width, height: info.height, channels: 3 as const } }
	const { alpha, box } = drawnBy(basePixels, partPixels, info.width)

	yield* Effect.promise(async () => {
		const edge = await sharp(alpha, { raw: { ...raw.raw, channels: 1 } })
			.extract(box)
			.blur(FADE)
			// Blurring gives back three channels.
			.extractChannel(0)
			.raw()
			.toBuffer()

		const piece = await sharp(partPixels, raw)
			.extract(box)
			.joinChannel(edge, { raw: { width: box.width, height: box.height, channels: 1 } })
			.png()
			.toBuffer()

		// Lighten keeps each pixel's brighter side: the base's floors, and the part's.
		await sharp(basePixels, raw)
			.composite([{ input: piece, left: box.left, top: box.top - up, blend: "lighten" }])
			.webp({ lossless: true })
			.toFile(path.join(sources, out))
	})

	yield* Effect.log(
		`merged ${over} into ${out}, ${box.width}x${box.height} at ${box.left},${box.top - up}`,
	)
})

const publish = Effect.fn("publish")(function* (
	sources: string,
	publicLayers: string,
	file: string,
) {
	const path = yield* Path.Path

	yield* Effect.promise(() =>
		sharp(path.join(sources, file))
			.resize(PUBLIC_SIZE, PUBLIC_SIZE)
			.webp({ effort: 6, quality: 80 })
			.toFile(path.join(publicLayers, file)),
	)
	yield* Effect.log(`wrote public/layers/${file}`)
})

const program = Effect.gen(function* () {
	const path = yield* Path.Path
	const root = path.resolve(import.meta.dirname, "..", "..")
	const sources = path.join(root, "effect-ui", "layer-sources")

	yield* Effect.forEach(MERGES, each => merge(sources, each), { concurrency: 1, discard: true })
	yield* Effect.forEach(
		PUBLISHED,
		file => publish(sources, path.join(root, "public", "layers"), file),
		{ concurrency: 1, discard: true },
	)
})

if (import.meta.main) program.pipe(Effect.provide(BunServices.layer), BunRuntime.runMain)
