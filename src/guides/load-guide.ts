import type { Guide } from "@/guides/guide"
import { Component } from "effect/ui"

/** What `import.meta.glob` gives for a folder of guides: one loader per file. */
export type GuideFiles = Record<string, () => Promise<Guide>>

export const Carousel = Component.lazy("Carousel", () => import("./carousel").then(m => m.Carousel))

/** Loads a guide by the path its record has, such as `content/relics/teddy-bear`. */
export const loadGuide = async (files: GuideFiles, path: string): Promise<Guide> => {
	const load = files[`../${path}.md`]

	if (load === undefined) throw new Error(`There is no guide at ${path}`)

	const guide = await load()

	// A carousel whose code comes after the page starts replaces what the server drew, and each one
	// then makes the browser restyle the whole guide.
	if (guide.carousels.length > 0) await Carousel.preload()

	return guide
}
