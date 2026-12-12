import { Array as Arr, Option, Predicate, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { locations, valveRoutes, type Location } from "@/data/gk-values"

/** The chosen location on each end. An empty string means nothing is chosen. */
export const ValveModel = Schema.Struct({
	green: Schema.String,
	pink: Schema.String,
})

export type ValveModel = typeof ValveModel.Type

export const initialValves: ValveModel = { green: "", pink: "" }

export const ValveMessage = UiSchema.TaggedEnum({
	GreenSelected: { location: Schema.String },
	PinkSelected: { location: Schema.String },
	Reset: {},
})

export type ValveMessage = typeof ValveMessage.Type

export const updateValves = (model: ValveModel, message: ValveMessage): ValveModel =>
	ValveMessage.match(message, {
		GreenSelected: ({ location }): ValveModel => ({ ...model, green: location }),
		PinkSelected: ({ location }) => ({ ...model, pink: location }),
		Reset: () => initialValves,
	})

export const hasValveSelection = ({ green, pink }: ValveModel) => green !== "" || pink !== ""

/** Locations still open for one end once the other end is chosen. */
export const selectableLocations = (otherEnd: string) =>
	Arr.filter(locations, location => location !== otherEnd)

export interface ValveSetting {
	readonly name: Location
	/** The pressure to set. The pink cylinder's own location has none. */
	readonly pressure: Option.Option<number>
}

/** Settings for the chosen route, or an empty list when it is incomplete. */
export const valveSettings = ({ green, pink }: ValveModel): readonly ValveSetting[] =>
	Option.fromNullishOr(valveRoutes[`${green} to ${pink}`]).pipe(
		Option.match({
			onNone: () => [],
			onSome: route =>
				Arr.map(locations, name => ({
					name,
					pressure: Option.fromNullOr(route[name]).pipe(Option.filter(Predicate.isTruthy)),
				})),
		}),
	)

export const formatValveSettings = (settings: readonly ValveSetting[]) =>
	Arr.join(
		Arr.map(
			settings,
			({ name, pressure }) =>
				`${name}: ${Option.match(pressure, {
					onNone: () => "Pink Cylinder",
					onSome: value => String(value),
				})}`,
		),
		", ",
	)
