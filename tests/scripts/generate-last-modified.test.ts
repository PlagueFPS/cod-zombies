import { layer as BunFileSystemLayer } from "@effect/platform-bun/BunFileSystem"
import { layer as BunPathLayer } from "@effect/platform-bun/BunPath"
import { Effect, FileSystem, Layer, MutableHashSet, String as Str } from "effect"
import { afterEach, describe, expect, test, vi } from "vite-plus/test"
import {
	getAllContentFiles,
	parseGitBatchOutput,
	populateFilePaths,
	writeLastModified,
} from "@/scripts/generate-last-modified"
import { expectCauseTaggedError, expectExitFailure, expectExitSuccess } from "@/tests/helpers"
import { encodeLastModifiedData, type LastModifiedData } from "@/utils/manifest-schemas"
import { dateFrom } from "@/utils/system-time"

const testLayer = Layer.mergeAll(BunFileSystemLayer, BunPathLayer)

describe("populateFilePaths", () => {
	test("normalizes Windows separators and strips content prefix", () => {
		const all = MutableHashSet.empty<string>()
		MutableHashSet.add(all, "C:\\repo\\src\\content\\maps\\a.md")
		const out = populateFilePaths(all, "C:/repo")
		expect(Array.from(out).sort()).toEqual(["maps/a"])
	})
})

describe("parseGitBatchOutput", () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	test("parses timestamp and A line and assigns metadata", async () => {
		const all = MutableHashSet.empty<string>()
		MutableHashSet.add(all, "/repo/src/content/maps/foo.md")

		const git = `1700000000
A\tsrc/content/maps/foo.mdx
`

		const program = parseGitBatchOutput(git, all, "/repo").pipe(Effect.provide(testLayer))
		const exit = await Effect.runPromiseExit(program)
		const result = expectExitSuccess(exit)
		expect(result["maps/foo"]?.lastModified).toBe(1700000000000)
	})

	test("parses R rename lines using the new path", async () => {
		const all = MutableHashSet.empty<string>()
		MutableHashSet.add(all, "/repo/src/content/maps/new.md")

		const git = `1600000000
R100\tsrc/content/maps/old.mdx\tsrc/content/maps/new.mdx
`

		const program = parseGitBatchOutput(git, all, "/repo").pipe(Effect.provide(testLayer))
		const exit = await Effect.runPromiseExit(program)
		const result = expectExitSuccess(exit)
		expect(result["maps/new"]?.lastModified).toBe(1600000000000)
	})

	test("keeps the previous date when the newest commit is marked to skip dates", async () => {
		const all = MutableHashSet.empty<string>()
		MutableHashSet.add(all, "/repo/src/content/maps/foo.md")
		MutableHashSet.add(all, "/repo/src/content/maps/bar.md")

		const git = `1700000000\trefactor: format guides [skip dates] (#1)

M\tsrc/content/maps/foo.mdx
1650000000\tfix: correct a step in bar

M\tsrc/content/maps/bar.mdx
1600000000\tfeat: add foo and bar

A\tsrc/content/maps/foo.mdx
A\tsrc/content/maps/bar.mdx
`

		const program = parseGitBatchOutput(git, all, "/repo").pipe(Effect.provide(testLayer))
		const result = expectExitSuccess(await Effect.runPromiseExit(program))
		expect(result["maps/foo"]?.lastModified).toBe(1600000000000)
		expect(result["maps/bar"]?.lastModified).toBe(1650000000000)
	})

	test("keeps the dates from before the guides were Markdown", async () => {
		const all = MutableHashSet.make("/repo/src/content/maps/foo.md")

		const git = `1700000000\trefactor: store guides as Markdown [skip dates]

R090\tsrc/content/maps/foo.mdx\tsrc/content/maps/foo.md
1600000000\tfeat: add foo

A\tsrc/content/maps/foo.mdx
`

		const program = parseGitBatchOutput(git, all, "/repo").pipe(Effect.provide(testLayer))
		const result = expectExitSuccess(await Effect.runPromiseExit(program))
		expect(result["maps/foo"]?.lastModified).toBe(1600000000000)
	})

	test("dates added and renamed files from a commit marked to skip dates", async () => {
		const all = MutableHashSet.empty<string>()
		MutableHashSet.add(all, "/repo/src/content/maps/added.md")
		MutableHashSet.add(all, "/repo/src/content/maps/new.md")

		const git = `1700000000\trefactor: move guides [skip dates]

A\tsrc/content/maps/added.mdx
R100\tsrc/content/maps/old.mdx\tsrc/content/maps/new.mdx
`

		const program = parseGitBatchOutput(git, all, "/repo").pipe(Effect.provide(testLayer))
		const result = expectExitSuccess(await Effect.runPromiseExit(program))
		expect(result["maps/added"]?.lastModified).toBe(1700000000000)
		expect(result["maps/new"]?.lastModified).toBe(1700000000000)
	})

	test("uses current date for files missing from git history", async () => {
		vi.useFakeTimers()
		const fixed = dateFrom("2025-03-15T10:00:00.000Z")
		vi.setSystemTime(fixed)
		const all = MutableHashSet.empty<string>()
		MutableHashSet.add(all, "/repo/src/content/maps/orphan.md")
		const program = parseGitBatchOutput("", all, "/repo").pipe(Effect.provide(testLayer))
		const exit = await Effect.runPromiseExit(program)
		const result = expectExitSuccess(exit)
		expect(result["maps/orphan"]?.lastModified).toBe(fixed.getTime())
	})

	test("skips R lines with fewer than three tab parts; missing files use current date", async () => {
		vi.useFakeTimers()
		const fixed = dateFrom("2024-06-01T12:00:00.000Z")
		vi.setSystemTime(fixed)
		const all = MutableHashSet.empty<string>()
		MutableHashSet.add(all, "/repo/src/content/x.md")

		const git = `1700000000
R100\tshort
`

		const program = parseGitBatchOutput(git, all, "/repo").pipe(Effect.provide(testLayer))
		const exit = await Effect.runPromiseExit(program)
		const result = expectExitSuccess(exit)
		expect(result["x"]?.lastModified).toBe(fixed.getTime())
	})
})

describe("getAllContentFiles", () => {
	test("fails with DuplicateFilenameError when duplicate relative paths are reported", async () => {
		const mockFs = FileSystem.layerNoop({
			readDirectory: p => {
				const n = Str.replace(/\\/g, "/")(p)

				if (Str.endsWith("/content")(n)) return Effect.succeed(["dup"])

				if (Str.endsWith("/content/dup")(n)) return Effect.succeed(["a.md", "a.md"])

				return Effect.succeed([])
			},
		})

		const program = getAllContentFiles("/tmp/workspace/content").pipe(
			Effect.provide([mockFs, BunPathLayer]),
		)

		const exit = await Effect.runPromiseExit(program)
		const cause = expectExitFailure(exit)
		expectCauseTaggedError(cause, "DuplicateFilenameError")
	})
})

describe("writeLastModified", () => {
	const foo = { lastModified: 1600000000000, lastModifiedFormatted: "September 13, 2020" }
	const bar = { lastModified: 1650000000000, lastModifiedFormatted: "April 15, 2022" }
	const current = { version: "1.0", generated: "old", files: { "maps/foo": foo, "maps/bar": bar } }

	const encode = (data: LastModifiedData) => Effect.runSync(encodeLastModifiedData(data))

	const written = async (existing: string, files: Record<string, typeof foo>) => {
		const writes: string[] = []

		const mockFs = FileSystem.layerNoop({
			readFileString: () => Effect.succeed(existing),
			writeFileString: (_, content) => Effect.sync(() => void writes.push(content)),
		})

		const data = { version: "1.0", generated: "new", files }
		const program = writeLastModified("/out.json", data).pipe(Effect.provide(mockFs))
		expectExitSuccess(await Effect.runPromiseExit(program))

		return writes
	}

	test("leaves the file alone when only the time and the order differ", async () => {
		const writes = await written(encode(current), { "maps/bar": bar, "maps/foo": foo })
		expect(writes).toEqual([])
	})

	test.each([
		["a date changed", encode(current), { "maps/foo": bar, "maps/bar": bar }],
		["a guide was removed", encode(current), { "maps/foo": foo }],
		["the file can't be read as dates", "{", { "maps/foo": foo }],
	])("writes the file when %s", async (_, existing, files) => {
		const writes = await written(existing, files)
		expect(writes).toEqual([encode({ version: "1.0", generated: "new", files })])
	})
})
