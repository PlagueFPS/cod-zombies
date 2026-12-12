import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { layer as BunFileSystemLayer } from "@effect/platform-bun/BunFileSystem"
import { layer as BunPathLayer } from "@effect/platform-bun/BunPath"
import { Effect, Layer, String as Str, Option } from "effect"
import { afterEach, beforeEach, describe, expect, test } from "vite-plus/test"
import { generateContentPaths } from "@/scripts/generate-content-paths"
import { expectCauseHasString, expectExitFailure, expectExitSuccess } from "@/tests/helpers"

const testLayer = Layer.mergeAll(BunFileSystemLayer, BunPathLayer)

describe("generateContentPaths", () => {
	let prevCwd: string

	beforeEach(() => {
		prevCwd = process.cwd()
	})

	afterEach(() => {
		process.chdir(prevCwd)
	})

	test("fails with Exit when content directory is missing", async () => {
		const root = mkdtempSync(join(tmpdir(), "codz-content-"))
		process.chdir(root)

		const program = generateContentPaths(root).pipe(Effect.provide(testLayer))
		const exit = await Effect.runPromiseExit(program)
		const cause = expectExitFailure(exit)
		expectCauseHasString(cause, "Content directory does not exist")
		process.chdir(prevCwd)
		rmSync(root, { recursive: true, force: true })
	})

	test("sorts subdirectories and path literals deterministically", async () => {
		const root = mkdtempSync(join(tmpdir(), "codz-content-"))
		mkdirSync(join(root, "src", "content", "zebra"), { recursive: true })
		mkdirSync(join(root, "src", "content", "alpha"), { recursive: true })
		writeFileSync(join(root, "src", "content", "zebra", "z.md"), "# Z")
		writeFileSync(join(root, "src", "content", "alpha", "b.md"), "# B")
		writeFileSync(join(root, "src", "content", "alpha", "a.md"), "# A")

		mkdirSync(join(root, "src", "types", "generated"), { recursive: true })
		process.chdir(root)

		const program = generateContentPaths(root).pipe(Effect.provide(testLayer))
		const exit = await Effect.runPromiseExit(program)
		expectExitSuccess(exit)

		const out = readFileSync(
			join(root, "src", "types", "generated", "content-paths.gen.ts"),
			"utf-8",
		)

		const alphaBlock = Option.getOrElse(Str.indexOf("export type AlphaPaths")(out), () => -1)
		const zebraBlock = Option.getOrElse(Str.indexOf("export type ZebraPaths")(out), () => -1)
		expect(alphaBlock).toBeGreaterThan(-1)
		expect(zebraBlock).toBeGreaterThan(-1)
		expect(alphaBlock).toBeLessThan(zebraBlock)

		expect(out).toContain('"content/alpha/a"')
		expect(out).toContain('"content/alpha/b"')
		const aIdx = Option.getOrElse(Str.indexOf('"content/alpha/a"')(out), () => -1)
		const bIdx = Option.getOrElse(Str.indexOf('"content/alpha/b"')(out), () => -1)
		expect(aIdx).toBeLessThan(bIdx)

		const unionIdx = Option.getOrElse(Str.indexOf("export type ContentPaths =")(out), () => -1)
		expect(Str.slice(unionIdx)(out)).toMatch(/AlphaPaths\s*\|\s*ZebraPaths/)

		process.chdir(prevCwd)
		rmSync(root, { recursive: true, force: true })
	})

	test("discovers uppercase and nested Markdown while excluding hidden names, root files and linked directories", async () => {
		const root = mkdtempSync(join(tmpdir(), "codz-content-"))
		const content = join(root, "src/content")

		try {
			for (const dir of [
				"zebra",
				"alpha/nested",
				"empty",
				".hidden",
				"alpha/.hidden",
				"alpha/directory.md",
			]) {
				mkdirSync(join(content, dir), { recursive: true })
			}

			for (const file of [
				"root.md",
				"alpha/z.MD",
				"alpha/a.mD",
				"alpha/nested/deep.md",
				"zebra/b.md",
				".hidden/secret.md",
				"alpha/.hidden/secret.md",
				"alpha/.secret.md",
				"alpha/notes.txt",
			]) {
				writeFileSync(join(content, file), "fixture")
			}

			mkdirSync(join(root, "external"))
			writeFileSync(join(root, "external/outside.md"), "fixture")
			symlinkSync(join(root, "external"), join(content, "alpha/linked-directory"), "dir")
			symlinkSync(join(root, "external/outside.md"), join(content, "alpha/linked-file.MD"), "file")
			await Effect.runPromise(generateContentPaths(root).pipe(Effect.provide(testLayer)))
			const out = readFileSync(join(root, "src/types/generated/content-paths.gen.ts"), "utf-8")
			expect(out).toContain("export type AlphaPaths =")
			expect(out).toContain('"content/alpha/a"')
			expect(out).toContain('"content/alpha/linked-file"')
			expect(out).toContain('"content/alpha/nested/deep"')
			expect(out).toContain('"content/alpha/z"')
			expect(out).toContain("export type EmptyPaths = never;")
			expect(out).toContain("export type ZebraPaths =")
			expect(out).toContain('"content/zebra/b"')
			expect(out).toContain("export type ContentPaths = AlphaPaths | EmptyPaths | ZebraPaths;")
			expect(out).not.toContain('"content/root"')
			expect(out).not.toContain(".hidden")
			expect(out).not.toContain("secret")
			expect(out).not.toContain("notes")
			expect(out).not.toContain('"content/alpha/directory"')
			expect(out).not.toContain("linked-directory")
			expect(out).not.toContain("outside")
		} finally {
			rmSync(root, { recursive: true, force: true })
		}
	})

	test("empty md subtree yields never type for that directory", async () => {
		const root = mkdtempSync(join(tmpdir(), "codz-content-"))
		mkdirSync(join(root, "src", "content", "emptydir"), { recursive: true })
		mkdirSync(join(root, "src", "types", "generated"), { recursive: true })
		process.chdir(root)

		const program = generateContentPaths(root).pipe(Effect.provide(testLayer))
		const exit = await Effect.runPromiseExit(program)
		expectExitSuccess(exit)

		const out = readFileSync(
			join(root, "src", "types", "generated", "content-paths.gen.ts"),
			"utf-8",
		)

		expect(out).toContain("export type EmptydirPaths = never;")

		process.chdir(prevCwd)
		rmSync(root, { recursive: true, force: true })
	})
})
