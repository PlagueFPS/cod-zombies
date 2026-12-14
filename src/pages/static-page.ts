import type { Drawn } from "@/types/view"
import { Schema } from "effect"
import { Html, type HtmlHead } from "effect/ui/html"

interface StaticPage {
	readonly name: string
	readonly head: ReadonlyArray<HtmlHead.Entry>
	readonly view: <M>(h: Html.H<M>) => Drawn<M>
}

/** A page that keeps no state of its own. */
export const staticPage = ({ name, head, view }: StaticPage) =>
	Html.component({ name, model: Schema.Null, message: Schema.Never }).make({
		init: () => null,
		update: $ => $.model,
		head: () => head,
		view: h => view(h),
	})
