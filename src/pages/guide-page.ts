import type { Crumb } from "@/components/layout/breadcrumbs"
import type { Guide } from "@/guides/guide"
import type { Drawn } from "@/types/ui"
import { Effect, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { Command, Component, Router } from "effect/ui"
import { Html, type HtmlHead } from "effect/ui/html"
import { NotFound } from "@/components/layout/not-found"
import { GuideQuery } from "@/guides/guide-query"
import { AppRoute } from "@/routes"
// Loads with the page's own code, so its guide is one request away, not two.
import "@/guides/load-guide"
import { Lookup } from "@/routing/lookup"
import { notFoundHead } from "@/seo"
import { capitalize } from "@/utils/format"

/** Corrects the address in place. `Router.replace` would drop its `#heading`. */
class CorrectAddress extends Command.Service<CorrectAddress>()("pages/CorrectAddress", {
	args: { route: AppRoute },
}) {}

const correctAddressLayer = CorrectAddress.toLayer(
	Effect.map(
		Router.Router,
		router =>
			({ route }) =>
				Effect.asVoid(
					router.navigate(`${AppRoute.print(route)}${router.location().hash}`, { replace: true }),
				),
	),
)

interface GuidePage<Params, Found> {
	readonly name: string
	/** The params of the page's route. */
	readonly params: Schema.Codec<Params, unknown>
	/** Finds the record behind an address, the same way the server does. */
	readonly find: (params: Params) => Lookup<Found>
	/** The path of the record's guide. */
	readonly guideOf: (found: Found) => string
	readonly head: (found: Found) => ReadonlyArray<HtmlHead.Entry>
	readonly view: <M>(h: Html.H<M>, found: Found, guide: Guide) => Drawn<M>
	/** What the page says when nothing has the address. */
	readonly missing: (params: Params) => {
		/** What was asked for, such as `Relic`. */
		readonly resource: string
		readonly id: string
		/** The pages above it, which are offered instead. */
		readonly listings: ReadonlyArray<Crumb>
	}
}

/**
 * The page of a record with a guide, for any address of its route. It looks the record up each time
 * it draws, as a "New" badge runs out, and moves an address with the wrong game or map in it.
 */
export const guidePage = <Params, Found>({
	name,
	params,
	find,
	guideOf,
	head,
	view,
	missing,
}: GuidePage<Params, Found>) =>
	Html.component({
		name,
		props: Schema.Struct({ params }),
		model: Schema.Null,
		message: Schema.Never,
		// The app's placeholder, which it also shows while the page's own code loads.
		slots: ["loading"],
		queries: {
			guide: {
				query: GuideQuery,
				args: ({ props }) =>
					Lookup.$match(find(props.params), {
						Found: ({ value }) => ({ path: guideOf(value) }),
						Moved: ({ value }) => ({ path: guideOf(value) }),
						Missing: () => undefined,
					}),
			},
		},
	})
		.make({
			init: $ => {
				const found = find($.props.params)
				const opened = $.set(null)

				return Lookup.$is("Moved")(found)
					? opened.run(CorrectAddress.make({ route: found.route }).pipe(Command.asNoop))
					: opened
			},
			update: $ => $.model,
			head: ({ props }) =>
				Lookup.$match(find(props.params), {
					Found: ({ value }) => head(value),
					Moved: ({ value }) => head(value),
					Missing: () => notFoundHead(),
				}),
			view: h => {
				const draw = ({ value }: { readonly value: Found }) =>
					AsyncResult.isSuccess(h.queries.guide)
						? view(h, value, h.queries.guide.value)
						: h.slots.loading

				return Lookup.$match(find(h.props.params), {
					Found: draw,
					Moved: draw,
					Missing: () => {
						const { resource, id, listings } = missing(h.props.params)
						const title = capitalize(id)

						return NotFound(h, {
							resource,
							name: title,
							trail: [...listings, { title, href: "" }],
						})
					},
				})
			},
		})
		.pipe(Component.provide(correctAddressLayer))
