import { BunServices, BunRuntime } from "@effect/platform-bun"
import {
	Predicate,
	Clock,
	Effect,
	FileSystem,
	Option,
	Path,
	Schema,
	Ref,
	Match,
	Array as Arr,
	Number as Num,
} from "effect"
import { Command, Flag, Prompt } from "effect/cli"
import sharp, { type Sharp } from "sharp"
import { generateImagePaths } from "@/scripts/generate-image-paths"
import { walkImageFiles } from "@/scripts/image-file-walk"
import {
	getCategoryFromRelativePath,
	getVariantWidths,
	shouldGenerateVariants,
	variantFileName,
} from "@/scripts/image-variant-policy"

export class ImageOptimizationError extends Schema.TaggedError<
	ImageOptimizationError,
	{ readonly brand: unique symbol }
>()("ImageOptimizationError", {
	message: Schema.String,
	cause: Schema.Defect(),
}) {}

const DEFAULT_SOURCE_DIR = "./newassets"

const DEFAULT_COPY_DIR = "./oldassets"

const MAX_EFFORT = 6

const MAX_QUALITY = 80

const DEFAULT_MAX_WIDTH = 1920

const PREVIEW_WIDTH = 640

const MAP_WIDTH = 2048

export const ICON_LARGE_SIZE = 256

export const ICON_SMALL_SIZE = 128

export type EncodeWebpOptions = {
	readonly withoutEnlargement?: boolean
	readonly height?: number
}

export function encodeWebp(
	image: Sharp,
	width?: number,
	options?: EncodeWebpOptions,
): Promise<Buffer> {
	let pipeline = image.rotate()

	if (Predicate.isNotUndefined(width)) {
		pipeline = pipeline.resize({
			width,
			height: options?.height,
			withoutEnlargement: options?.withoutEnlargement ?? true,
		})
	}

	return pipeline.webp({ effort: MAX_EFFORT, quality: MAX_QUALITY }).toBuffer()
}

export const getIconTargetSize = (sourceWidth: number): number =>
	sourceWidth >= ICON_LARGE_SIZE ? ICON_LARGE_SIZE : ICON_SMALL_SIZE

const dirOption = Flag.Directory("output-dir").pipe(
	Flag.withAlias("o"),
	Flag.withDescription("Output directory where optimized images will be stored. (required)"),
)

const sourceOption = Flag.Directory("source-dir").pipe(
	Flag.withDefault(DEFAULT_SOURCE_DIR),
	Flag.withAlias("s"),
	Flag.withDescription(
		`Source directory containing images to optimize. (default: ${DEFAULT_SOURCE_DIR})`,
	),
)

const previewFlag = Flag.Boolean("preview").pipe(
	Flag.optional,
	Flag.withDescription("Resize images to 640px width with no variants."),
)

const mapFlag = Flag.Boolean("map").pipe(
	Flag.optional,
	Flag.withDescription("Resize images to 2048px width with no variants, without upscaling."),
)

const iconFlag = Flag.Boolean("icon").pipe(
	Flag.optional,
	Flag.withDescription(
		"Resize images to 256x256 if wider than or equal to 256px, or 128x128 if narrower, with no variants.",
	),
)

const encodeWebpEffect = Effect.fnUntraced(function* (
	image: Sharp,
	asset: string,
	width?: number,
	options?: EncodeWebpOptions,
) {
	return yield* Effect.tryPromise({
		try: () => encodeWebp(image, width, options),
		catch: cause =>
			ImageOptimizationError.make({
				message: Predicate.isUndefined(width)
					? `Failed to encode base image: ${asset}`
					: `Failed to encode ${width}px variant: ${asset}`,
				cause,
			}),
	})
})

/**
 * Silently creates `dir` and any missing parents (`mkdir -p`).
 *
 * Used for nested output folders (e.g. `out/maps/`) and the `oldassets` copy tree.
 * Those paths are processing side effects, not the user-supplied `--output-dir`.
 *
 * @param dir - Directory to create if it does not already exist
 */
const ensureDirectory = Effect.fnUntraced(function* (dir: string) {
	const fs = yield* FileSystem.FileSystem
	yield* Effect.filterOrElse(
		fs.exists(dir),
		exists => exists,
		() => fs.makeDirectory(dir, { recursive: true }),
	)
})

/**
 * Ensures the user-supplied `--output-dir` exists before optimization starts.
 *
 * If the directory is missing, prompts to confirm creation. Declining fails with
 * {@link ImageOptimizationError} and leaves source files untouched. Nested folders
 * under this path are created later via `ensureDirectory` without another prompt.
 *
 * @param dir - Output directory from `--output-dir`
 */
const ensureOutputDirectory = Effect.fn("ensureOutputDirectory")(function* (dir: string) {
	const fs = yield* FileSystem.FileSystem

	if (yield* fs.exists(dir)) return

	const confirmed = yield* Prompt.run(
		Prompt.Confirm({
			message: `Output directory does not exist: ${dir}. Create it?`,
			initial: true,
		}),
	)

	if (!confirmed) {
		return yield* ImageOptimizationError.make({
			message: `Output directory does not exist: ${dir}`,
			cause: dir,
		})
	}

	yield* fs.makeDirectory(dir, { recursive: true })
	yield* Effect.log(`Created output directory: ${dir}`)
})

export type OptimizeMode = "default" | "preview" | "map" | "icon"

export type OptimizeCliOptions = {
	readonly dir: string
	readonly source: string
	readonly preview: Option.Option<boolean>
	readonly map: Option.Option<boolean>
	readonly icon: Option.Option<boolean>
}

export const getOptimizeMode = (args: OptimizeCliOptions): OptimizeMode => {
	if (Option.contains(args.preview, true)) return "preview"

	if (Option.contains(args.map, true)) return "map"

	if (Option.contains(args.icon, true)) return "icon"

	return "default"
}

export const requireImageWidth = (
	metadata: Readonly<{ width?: number }>,
	asset: string,
): Effect.Effect<number, ImageOptimizationError> =>
	Schema.decodeUnknownEffect(Schema.Struct({ width: Schema.Finite }))(metadata).pipe(
		Effect.mapBoth({
			onSuccess: value => value.width,
			onFailure: () =>
				ImageOptimizationError.make({
					message: `Image has no width metadata: ${asset}`,
					cause: asset,
				}),
		}),
	)

export const optimizeAssetsEffect = (args: OptimizeCliOptions) =>
	Effect.gen(function* () {
		const enabledExclusiveFlags = Arr.flatMap(
			[
				["--preview", args.preview],
				["--map", args.map],
				["--icon", args.icon],
			] as const,
			([name, flag]) => (Option.contains(flag, true) ? [name] : []),
		)

		if (enabledExclusiveFlags.length > 1) {
			return yield* ImageOptimizationError.make({
				message: `Cannot use ${Arr.join(enabledExclusiveFlags, " and ")} together.`,
				cause: args,
			})
		}

		const { dir: targetDir, source } = args
		const mode = getOptimizeMode(args)
		const fs = yield* FileSystem.FileSystem
		const path = yield* Path.Path

		const outputCategory = getCategoryFromRelativePath(
			path.relative(path.resolve("public"), path.resolve(targetDir)),
		)

		yield* ensureOutputDirectory(targetDir)

		const assets = yield* walkImageFiles(source, {
			format: "relative",
			includeVariants: false,
		})

		const numRef = yield* Ref.make(0)
		const inPlace = path.resolve(source) === path.resolve(targetDir)

		if (!inPlace) {
			yield* ensureDirectory(DEFAULT_COPY_DIR)
		}

		const startTime = yield* Clock.currentTimeMillis
		yield* Effect.forEach(
			assets,
			relativeAsset =>
				Effect.gen(function* () {
					const extension = path.extname(relativeAsset)
					const relativeDir = path.dirname(relativeAsset)
					const baseName = path.basename(relativeAsset, extension)
					const category = outputCategory ?? getCategoryFromRelativePath(relativeAsset)
					const sourcePath = path.join(source, relativeAsset)
					const outputDir = relativeDir === "." ? targetDir : path.join(targetDir, relativeDir)

					yield* ensureDirectory(outputDir)

					const imageBuffer = yield* fs.readFile(sourcePath)
					const image = sharp(imageBuffer)

					const metadata = yield* Effect.tryPromise({
						try: () => image.metadata(),
						catch: cause =>
							ImageOptimizationError.make({
								message: `Failed to read image metadata: ${relativeAsset}`,
								cause,
							}),
					})

					const sourceWidth = yield* requireImageWidth(metadata, relativeAsset)

					yield* Effect.log(`Transforming image: ${relativeAsset}`)

					const baseFileName = `${baseName}.webp`

					const baseBuffer = yield* Match.value(mode).pipe(
						Match.when("preview", () =>
							encodeWebpEffect(image, relativeAsset, PREVIEW_WIDTH, {
								withoutEnlargement: false,
							}),
						),
						Match.when("map", () =>
							encodeWebpEffect(image, relativeAsset, MAP_WIDTH, {
								withoutEnlargement: true,
							}),
						),
						Match.when("icon", () => {
							const iconSize = getIconTargetSize(sourceWidth)

							return encodeWebpEffect(image, relativeAsset, iconSize, {
								withoutEnlargement: false,
								height: iconSize,
							})
						}),
						Match.orElse(() =>
							encodeWebpEffect(image, relativeAsset, DEFAULT_MAX_WIDTH, {
								withoutEnlargement: true,
							}),
						),
					)

					yield* fs.writeFile(path.join(outputDir, baseFileName), baseBuffer)

					if (mode === "default" && shouldGenerateVariants(category)) {
						const variantWidths = getVariantWidths({ sourceWidth, category })
						yield* Effect.forEach(
							variantWidths,
							width =>
								Effect.gen(function* () {
									const variantBuffer = yield* encodeWebpEffect(image, relativeAsset, width)
									yield* fs.writeFile(
										path.join(outputDir, variantFileName(baseName, width)),
										variantBuffer,
									)
								}),
							{ concurrency: 2 },
						)
					}

					if (!inPlace) {
						const copyDestDir =
							relativeDir === "." ? DEFAULT_COPY_DIR : path.join(DEFAULT_COPY_DIR, relativeDir)

						yield* ensureDirectory(copyDestDir)
						yield* fs.copyFile(sourcePath, path.join(copyDestDir, path.basename(relativeAsset)))
						yield* fs.remove(sourcePath)
					}

					yield* Ref.update(numRef, Num.increment)
					const currentAsset = yield* Ref.get(numRef)
					yield* Effect.log(
						`Transformed: ${relativeDir === "." ? baseFileName : `${relativeDir}/${baseFileName}`}; ${currentAsset}/${assets.length}`,
					)
				}).pipe(Effect.withLogSpan("transform_asset")),
			{ concurrency: 12 },
		)

		const writtenAmount = yield* Ref.get(numRef)
		const endTime = yield* Clock.currentTimeMillis.pipe(Effect.map(endTime => endTime - startTime))
		const totalTime = `${(endTime / 1000).toFixed(2)}s`
		yield* Effect.log(
			`Successfully optimized ${writtenAmount}/${assets.length} images in ${totalTime}!`,
		)
	}).pipe(Effect.withLogSpan("optimize_assets"))

export const optimizeCommand = Command.make(
	"optimize",
	{
		dir: dirOption,
		source: sourceOption,
		preview: previewFlag,
		map: mapFlag,
		icon: iconFlag,
	},
	(args: OptimizeCliOptions) =>
		optimizeAssetsEffect(args).pipe(
			Effect.tap(() =>
				Effect.gen(function* () {
					yield* Effect.log("Regenerating image paths and variant manifest...")
					yield* generateImagePaths(process.cwd())
				}),
			),
		),
)

if (import.meta.main) {
	sharp.concurrency(1)

	Command.run(optimizeCommand, {
		version: "1.0.0",
	}).pipe(Effect.provide(BunServices.layer), BunRuntime.runMain)
}
