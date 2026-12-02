import { readFileSync } from "node:fs"
import { join } from "node:path"
import { Array as Arr, Predicate, String as Str } from "effect"

const SRC_DIR = join(process.cwd(), "src")

const IMPORT_RE = /^import\s+(\w+)\s+from\s+"@\/([^"]+)"/gm

const JSX_TAG_RE = /<([A-Z]\w*)/g

const DEFAULT_EXPORT_RE = /^export default function (\w+)/m

/** Name a component is declared with, which is the only name guides may import it under. */
function declaredName(modulePath: string): string | undefined {
	return DEFAULT_EXPORT_RE.exec(readFileSync(join(SRC_DIR, `${modulePath}.tsx`), "utf8"))?.[1]
}

export function mdxComponentNameMessages(label: string, content: string): string[] {
	const messages: string[] = []
	const imported = new Set<string>()

	for (const [, name, modulePath] of Str.matchAll(IMPORT_RE)(content)) {
		if (Predicate.isUndefined(name) || Predicate.isUndefined(modulePath)) continue
		imported.add(name)
		const expected = declaredName(modulePath)

		if (name !== expected) {
			messages.push(`${label} imports ${name} from "@/${modulePath}", which exports ${expected}`)
		}
	}

	const used = new Set(Arr.map(Arr.fromIterable(Str.matchAll(JSX_TAG_RE)(content)), tag => tag[1]))

	for (const name of used) {
		if (Predicate.isNotUndefined(name) && !imported.has(name)) {
			messages.push(`${label} uses <${name}> without importing it`)
		}
	}

	return messages
}
