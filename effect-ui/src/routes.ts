import { Schema } from "effect"
import { Route } from "effect/ui"

export const AppRoute = Route.union({
	Home: Route.make("/"),
	Map: Route.make("/maps/:mapId", { params: { mapId: Schema.String } }),
	NotFound: Route.make("/*"),
})
