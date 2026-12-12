import type { Guide } from "@/guides/guide"
import { fileURLToPath } from "node:url"
import { Array as Arr, String as Str } from "effect"
import { type Plugin, runnerImport } from "vite-plus"

interface Compiler {
	readonly compileGuide: (source: string, name: string) => Guide
}

const compilerPath = fileURLToPath(new URL("../../src/guides/compile.ts", import.meta.url))

const loadCompiler = () =>
	runnerImport<Compiler>(compilerPath, { configFile: false, resolve: { tsconfigPaths: true } })

const guidePath = /\/src\/content\/(.+)\.md$/

/**
 * Compiles each guide in `src/content` to JSON. The parser and the item registries run here, so
 * a page ships its own words and tips and nothing else. A guide with an unknown island, attribute
 * or item fails the build.
 */
export const guides = (): Plugin => {
	let compiler: ReturnType<typeof loadCompiler> | undefined

	return {
		name: "guides",
		async watchChange(id) {
			// An edited item or date changes what guides compile to.
			const loaded = await compiler

			if (Arr.some(loaded?.dependencies ?? [], dependency => Str.endsWith(dependency)(id)))
				compiler = undefined
		},
		transform: {
			filter: { id: guidePath },
			async handler(source, id) {
				const name = guidePath.exec(id)?.[1]

				if (name === undefined) return undefined

				const { module, dependencies } = await (compiler ??= loadCompiler())

				for (const dependency of dependencies) this.addWatchFile(dependency)

				try {
					return {
						code: `export default ${JSON.stringify(module.compileGuide(source, name))}`,
						map: null,
					}
				} catch (cause) {
					throw new Error(`Can't compile the guide ${name}`, { cause })
				}
			},
		},
	}
}
