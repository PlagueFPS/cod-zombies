import type { Guide } from "@/guides/guide"
import { Effect, Schema } from "effect"
import { Query } from "effect/ui"
import { onDemand } from "@/utils/on-demand"

/** Every guide, by the path its record has, such as `content/relics/teddy-bear`. */
export const guides = onDemand<Guide>(path =>
	import("./load-guide").then(({ loadGuide }) => loadGuide(path)),
)

/** The guide a page shows. One that doesn't load fails the page, which offers a retry. */
export class GuideQuery extends Query.Service<GuideQuery>()("guides/GuideQuery", {
	args: { path: Schema.String },
	success: guides.schema,
	staleTime: "Infinity",
}) {}

export const guideQueryLayer = GuideQuery.toLayer(({ path }) =>
	Effect.promise(() => guides.load(path)),
)
