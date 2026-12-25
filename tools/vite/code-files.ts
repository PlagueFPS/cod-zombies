// oxlint-disable-next-line effecttsgo/node-builtin-import -- Vite reads plugins outside an Effect runtime.
import { relative } from "node:path"
import { Array as Arr, Record as Rec } from "effect"
import { normalizePath, type Plugin } from "vite-plus"

const virtualId = "virtual:code-files"

/**
 * Tells the server which built files each module that loads on demand needs, by the module's path from
 * the project root. `virtual:code-files` holds none in dev, where nothing is bundled.
 *
 * The client builds before the server, which reads what this kept from it.
 */
export const codeFiles = (): Plugin => {
	let root = ""
	const files: Record<string, ReadonlyArray<string>> = {}

	return {
		name: "code-files",
		sharedDuringBuild: true,
		configResolved(config) {
			root = config.root
		},
		generateBundle(_, bundle) {
			if (this.environment.name !== "client") return

			const chunks = Arr.flatMap(Rec.values(bundle), output =>
				output.type === "chunk" ? [output] : [],
			)

			const importsOf = new Map(Arr.map(chunks, chunk => [chunk.fileName, chunk.imports] as const))

			/** The file and all it imports, which the browser needs before it runs. */
			const closureOf = (file: string) => {
				const needed = new Set([file])

				for (const name of needed) for (const next of importsOf.get(name) ?? []) needed.add(next)

				return needed
			}

			const entry = Arr.flatMap(chunks, chunk => (chunk.isEntry ? [chunk.fileName] : []))
			const always = new Set(Arr.flatMap(entry, file => [...closureOf(file)]))

			// The page's own script tag loads the entry, but nothing names what it imports.
			files.entry = Arr.filter([...always], file => !entry.includes(file))

			for (const chunk of chunks) {
				for (const id of chunk.moduleIds) {
					if (Arr.isReadonlyArrayEmpty(this.getModuleInfo(id)?.dynamicImporters ?? [])) continue

					files[normalizePath(relative(root, id))] = Arr.filter(
						[...closureOf(chunk.fileName)],
						file => !always.has(file),
					)
				}
			}
		},
		resolveId: source => (source === virtualId ? `\0${virtualId}` : undefined),
		load: id => (id === `\0${virtualId}` ? `export default ${JSON.stringify(files)}` : undefined),
	}
}
