import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { Array as Arr, Schema, String as Str } from "effect"
import { compileGuide } from "@/guides/compile"

const CONTENT = join(process.cwd(), "src/content")

/** Every guide, compiled as the build does it. `name` is its path under `src/content`. */
export const corpus = Arr.map(
	Arr.filter(readdirSync(CONTENT, { recursive: true, encoding: "utf8" }), Str.endsWith(".md")),
	file => {
		const name = Str.replace(/\.md$/, "")(file)
		const source = readFileSync(join(CONTENT, file), "utf8")

		return { name, source, guide: compileGuide(source, name) }
	},
)

const isLink = Schema.is(Schema.TaggedStruct("Link", { url: Schema.String }))

/** Every link in a guide, as it is written. */
export const linksOf = ({ guide }: (typeof corpus)[number]) => {
	const links: Array<string> = []

	// The links of a guide are plain data, wherever they sit, so reading the JSON finds them all.
	JSON.parse(JSON.stringify(guide.document), (_, value) => {
		if (isLink(value)) links.push(value.url)

		return value
	})

	return links
}
