import { execSync } from "node:child_process"
import { runMain } from "@effect/platform-bun/BunRuntime"
import { layer as BunServicesLayer } from "@effect/platform-bun/BunServices"
import {
	DateTime,
	Effect,
	Equal,
	FileSystem,
	MutableHashMap,
	MutableHashSet,
	Option,
	Path,
	Ref,
	Schema,
	Array as Arr,
	String as Str,
	Record as Rec,
	pipe,
} from "effect"
import { DATE_OPTIONS } from "@/utils/constants"
import {
	decodeLastModifiedData,
	encodeLastModifiedData,
	type FileMetadata,
	type LastModifiedData,
} from "@/utils/manifest-schemas"
import { nowDate } from "@/utils/system-time"

export class DuplicateFilenameError extends Schema.TaggedError<
	DuplicateFilenameError,
	{ readonly brand: unique symbol }
>()("DuplicateFilenameError", {
	message: Schema.String,
}) {}

const toPosixPath = Str.replace(/\\/g, "/")

const stripSrcContentPrefix = Str.replace(/^src\/content\//, "")

const stripContentPrefix = Str.replace(/^content\//, "")

/** Guides were MDX once, so their older history is under `.mdx`. */
const stripExtension = Str.replace(/\.mdx?$/, "")

export const populateFilePaths = (
	allFiles: MutableHashSet.MutableHashSet<string>,
	repoRoot: string,
) => {
	const filePaths = MutableHashSet.empty<string>()
	const repoRootNormalized = toPosixPath(repoRoot)

	for (const filePath of allFiles) {
		const relativePath = Str.replace(
			`${repoRootNormalized}/src/content/`,
			"",
		)(toPosixPath(filePath))

		MutableHashSet.add(filePaths, stripExtension(relativePath))
	}

	return filePaths
}

/** A guide's name, such as `relics/haunting`, whatever its file's extension was at the time. */
const normalizeContentPath = (path: string) =>
	pipe(path, toPosixPath, stripSrcContentPrefix, stripContentPrefix, stripExtension)

/**
 * Commits with this in their subject don't change the last-modified date of the files they edit.
 * The PR title needs it too, because a squash merge keeps only the title.
 */
export const SKIP_DATES_MARKER = "[skip dates]"

const GitTimestampSchema = Schema.String.pipe(
	Schema.check(Schema.isPattern(/^\d+$/)),
	Schema.decodeTo(Schema.FiniteFromString.pipe(Schema.check(Schema.isInt()))),
)

const GitFileLineSchema = Schema.Union([
	Schema.Tuple([Schema.Literals(["A", "M"]), Schema.NonEmptyString]),
	Schema.Tuple([
		Schema.String.pipe(Schema.check(Schema.isPattern(/^R/))),
		Schema.NonEmptyString,
		Schema.NonEmptyString,
	]),
])

const storeFileMetadata = Effect.fn("storeFileMetadata")(function* (
	path: string,
	currentTimestamp: Ref.Ref<Option.Option<DateTime.Utc>>,
	filePaths: MutableHashSet.MutableHashSet<string>,
	gitHistory: MutableHashSet.MutableHashSet<string>,
	result: Record<string, FileMetadata>,
) {
	if (!MutableHashSet.has(filePaths, path) || MutableHashSet.has(gitHistory, path)) {
		return
	}

	const timestamp = yield* Ref.get(currentTimestamp)

	if (Option.isNone(timestamp)) return

	MutableHashSet.add(gitHistory, path)
	result[path] = {
		lastModified: DateTime.toEpochMillis(timestamp.value),
		lastModifiedFormatted: DateTime.formatLocal(timestamp.value, DATE_OPTIONS),
	}
})

export const parseGitBatchOutput = Effect.fn("parseGitBatchOutput")(function* (
	output: string,
	allFiles: MutableHashSet.MutableHashSet<string>,
	repoRoot: string,
) {
	const lines = pipe(output, Str.trim, Str.split("\n"))
	const currentDate = yield* DateTime.make(nowDate()).pipe(Effect.fromOption)
	const currentTimestamp = yield* Ref.make(Option.none<DateTime.Utc>())
	const skipsDates = yield* Ref.make(false)
	const gitHistory = MutableHashSet.empty<string>()
	const filePaths = populateFilePaths(allFiles, repoRoot)
	const result: Record<string, FileMetadata> = {}

	// Dates for guides a skipped commit added or renamed, used when they have no older history.
	const fallbackHistory = MutableHashSet.empty<string>()
	const fallback: Record<string, FileMetadata> = {}

	for (const line of lines) {
		const [seconds, subject = ""] = Str.split(line, "\t")

		const timestamp = yield* Schema.decodeEffect(GitTimestampSchema)(seconds).pipe(
			Effect.option,
			Effect.map(Option.flatMap(seconds => DateTime.make(seconds * 1000))),
		)

		if (Option.isSome(timestamp)) {
			yield* Ref.set(currentTimestamp, timestamp)
			yield* Ref.set(skipsDates, Str.includes(SKIP_DATES_MARKER)(subject))
			continue
		}

		const record = yield* Schema.decodeUnknownEffect(GitFileLineSchema)(Str.split(line, "\t")).pipe(
			Effect.option,
		)

		const skipped = yield* Ref.get(skipsDates)

		if (skipped && Str.startsWith("M\t")(line)) continue

		yield* Option.match(record, {
			onNone: () => Effect.void,
			onSome: fields => {
				const relativePath = fields[2] ?? Str.trim(fields[1])

				return storeFileMetadata(
					normalizeContentPath(relativePath),
					currentTimestamp,
					filePaths,
					skipped ? fallbackHistory : gitHistory,
					skipped ? fallback : result,
				)
			},
		})
	}

	// For files not found in git, use current date
	for (const path of filePaths) {
		if (!MutableHashSet.has(gitHistory, path)) {
			result[path] = fallback[path] ?? {
				lastModified: DateTime.toEpochMillis(currentDate),
				lastModifiedFormatted: DateTime.formatLocal(currentDate, DATE_OPTIONS),
			}
		}
	}

	return result
})

export const getAllContentFiles = Effect.fn("getAllContentFiles")(function* (dir: string) {
	const path = yield* Path.Path
	const fs = yield* FileSystem.FileSystem
	const files = MutableHashSet.empty<string>()
	const pathCountMap = MutableHashMap.empty<string, number>()
	const subDirs = yield* fs.readDirectory(dir)

	yield* Effect.forEach(
		subDirs,
		subDir =>
			Effect.gen(function* () {
				const subDirPath = path.join(dir, subDir)
				const subFiles = yield* fs.readDirectory(subDirPath)
				const guides = Arr.filter(subFiles, Str.endsWith(".md"))

				for (const file of guides) {
					const fullPath = path.join(dir, subDir, file)
					MutableHashSet.add(files, fullPath)

					// Track relative paths to detect duplicates
					const relativePath = `${subDir}/${file}`

					const count = MutableHashMap.get(pathCountMap, relativePath).pipe(
						Option.getOrElse(() => 0),
					)

					MutableHashMap.set(pathCountMap, relativePath, count + 1)
				}
			}),
		{ concurrency: 1 },
	)

	// Check for duplicate paths (same path appearing multiple times)
	const duplicates: string[] = []

	for (const [relativePath, count] of pathCountMap) {
		if (count > 1) {
			duplicates.push(`${relativePath} (appears ${count} times)`)
		}
	}

	if (duplicates.length > 0) {
		return yield* DuplicateFilenameError.make({
			message: `Duplicate file paths detected:\n${Arr.join(duplicates, "\n")}`,
		})
	}

	return files
})

/**
 * Leaves the file alone when no guide's date changed. A new `generated` time alone would make the
 * workflow push a commit, and CI doesn't run on the workflow's commits.
 */
export const writeLastModified = Effect.fn("writeLastModified")(function* (
	outputPath: string,
	data: LastModifiedData,
) {
	const fs = yield* FileSystem.FileSystem

	const current = yield* fs
		.readFileString(outputPath)
		.pipe(Effect.flatMap(decodeLastModifiedData), Effect.option)

	if (
		Option.isSome(current) &&
		current.value.version === data.version &&
		Equal.equals(current.value.files, data.files)
	) {
		return yield* Effect.log("No dates changed, so the file was left alone")
	}

	const encodedData = yield* encodeLastModifiedData(data)
	yield* fs.writeFileString(outputPath, encodedData)
	yield* Effect.log(`Data written to: ${outputPath}`)
})

/** @param cwd - Workspace root (must contain `src/content/` and `src/data/` when run). */
export const generateLastModified = (cwd: string = process.cwd()) =>
	Effect.gen(function* () {
		const path = yield* Path.Path
		const contentDir = path.join(cwd, "src/content")
		const outputPath = path.join(cwd, `src/data/last-modified.json`)

		const allFiles = yield* getAllContentFiles(contentDir)

		const gitOutput = yield* Effect.try({
			try: () => {
				// Only this branch's history: other branches may hold edits that aren't merged yet.
				// Use --name-status to show renames (R lines), --diff-filter=AMR for added/modified/renamed
				const result = execSync(
					`git log --name-status --format="%ct%x09%s" --diff-filter=AMR -- "${contentDir}"`,
					{
						encoding: "utf-8",
						stdio: ["ignore", "pipe", "ignore"],
						maxBuffer: 10 * 1024 * 1024,
					},
				)

				return result || ""
			},
			catch: () => "",
		})

		const fileMetadata = yield* parseGitBatchOutput(gitOutput, allFiles, cwd)

		const lastModifiedData: LastModifiedData = {
			version: "1.0",
			generated: nowDate().toISOString(),
			files: fileMetadata,
		}

		yield* Effect.log(`Generated last modified dates for ${Rec.keys(fileMetadata).length} files`)
		yield* writeLastModified(outputPath, lastModifiedData)
	}).pipe(Effect.withLogSpan("generate_last_modified"), Effect.provide(BunServicesLayer))

if (import.meta.main) {
	runMain(generateLastModified(process.cwd()))
}
