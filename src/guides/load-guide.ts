import type { Guide } from "@/guides/guide"
import { preloadIslands } from "@/guides/lazy-islands"

/** One loader per guide, in a chunk apart from the app's own, as there are hundreds. */
const files = import.meta.glob<Guide>("../content/**/*.md", { import: "default" })

export const loadGuide = async (path: string) => {
	const load = files[`../${path}.md`]

	if (load === undefined) throw new Error(`There is no guide at ${path}`)

	const guide = await load()

	// Code that comes after the page starts would replace what the server drew, and each carousel then
	// makes the browser restyle the whole guide.
	await preloadIslands(guide.document)

	return guide
}
