import type { Crumb } from "@/components/breadcrumbs"
import type { Drawn } from "@/types/view"
import { Schema } from "effect"
import { Html, type HtmlHead } from "effect/ui/html"
import { NotFound } from "@/components/not-found"
import { notFoundHead } from "@/page-head"
import { capitalize } from "@/utils/shared-functions"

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

/** What a detail page shows for an id that names nothing. */
export const missingPage = ({
	resource,
	id,
	listings,
}: {
	/** What was asked for, such as `Relic`. */
	readonly resource: string
	readonly id: string
	/** The pages above it, which are offered instead. */
	readonly listings: ReadonlyArray<Crumb>
}) =>
	staticPage({
		name: "MissingPage",
		head: notFoundHead(),
		view: h =>
			NotFound(h, {
				resource,
				name: capitalize(id),
				trail: [...listings, { title: capitalize(id), href: "" }],
			}),
	})
