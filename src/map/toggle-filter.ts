import { Effect, Schema } from "effect"
import { Command, Router } from "effect/ui"
import { toggle } from "@/map/filters"
import { AppRoute } from "@/routes"

export const MapRoute = AppRoute.subset(["Map"])

export type MapRoute = typeof MapRoute.Type

/**
 * Shows or hides one kind of marker. It starts from the filters in the address, not from the ones on
 * the page, which lag a moment behind. So two quick presses both land.
 */
export class ToggleFilter extends Command.Service<ToggleFilter>()("map/ToggleFilter", {
	args: { route: MapRoute, ids: Schema.Array(Schema.String), id: Schema.String },
}) {}

export const toggleFilterLayer = ToggleFilter.toLayer(
	Effect.map(Router.Router, router => ({ route, ids, id }) => {
		const current = router.location().route

		return Schema.is(MapRoute)(current)
			? Effect.asVoid(router.patchSearch(route, { ...toggle(current.search, ids, id) }))
			: Effect.void
	}),
)
