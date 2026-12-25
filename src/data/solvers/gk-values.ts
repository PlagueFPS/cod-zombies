import { Array as Arr, Option, Predicate } from "effect"

export const locations = [
	"Armory",
	"Infirmary",
	"Department Store",
	"Supply Depot",
	"Dragon Command",
	"Tank Factory",
] as const

export type Location = (typeof locations)[number]

export interface ValveRoutes {
	[key: string]: {
		[location in Location]: number | null
	}
}

export const valveRoutes: ValveRoutes = {
	"Armory to Tank Factory": {
		Armory: 3,
		"Department Store": 2,
		Infirmary: 3,
		"Dragon Command": 1,
		"Supply Depot": 3,
		"Tank Factory": null,
	},
	"Armory to Department Store": {
		Armory: 1,
		"Supply Depot": 3,
		"Tank Factory": 1,
		Infirmary: 1,
		"Dragon Command": 2,
		"Department Store": null,
	},
	"Armory to Dragon Command": {
		Armory: 3,
		"Department Store": 2,
		Infirmary: 2,
		"Tank Factory": 2,
		"Supply Depot": 1,
		"Dragon Command": null,
	},
	"Armory to Supply Depot": {
		Armory: 2,
		"Tank Factory": 1,
		Infirmary: 1,
		"Department Store": 3,
		"Dragon Command": 1,
		"Supply Depot": null,
	},
	"Armory to Infirmary": {
		Armory: 2,
		"Tank Factory": 2,
		"Supply Depot": 1,
		"Dragon Command": 2,
		"Department Store": 2,
		Infirmary: null,
	},
	"Department Store to Armory": {
		"Department Store": 3,
		"Dragon Command": 3,
		Infirmary: 2,
		"Tank Factory": 2,
		"Supply Depot": 2,
		Armory: null,
	},
	"Department Store to Dragon Command": {
		"Department Store": 2,
		Infirmary: 2,
		"Tank Factory": 3,
		Armory: 1,
		"Supply Depot": 1,
		"Dragon Command": null,
	},
	"Department Store to Supply Depot": {
		"Department Store": 1,
		Armory: 2,
		"Tank Factory": 1,
		Infirmary: 3,
		"Dragon Command": 3,
		"Supply Depot": null,
	},
	"Department Store to Infirmary": {
		"Department Store": 1,
		Armory: 2,
		"Tank Factory": 2,
		"Supply Depot": 1,
		"Dragon Command": 3,
		Infirmary: null,
	},
	"Department Store to Tank Factory": {
		"Department Store": 2,
		Infirmary: 3,
		"Dragon Command": 1,
		"Supply Depot": 2,
		Armory: 2,
		"Tank Factory": null,
	},
	"Dragon Command to Supply Depot": {
		"Dragon Command": 2,
		"Department Store": 2,
		Infirmary: 2,
		"Tank Factory": 3,
		Armory: 1,
		"Supply Depot": null,
	},
	"Dragon Command to Infirmary": {
		"Dragon Command": 1,
		"Supply Depot": 3,
		"Tank Factory": 3,
		Armory: 3,
		"Department Store": 2,
		Infirmary: null,
	},
	"Dragon Command to Tank Factory": {
		"Dragon Command": 3,
		Infirmary: 1,
		"Department Store": 1,
		Armory: 1,
		"Supply Depot": 3,
		"Tank Factory": null,
	},
	"Dragon Command to Department Store": {
		"Dragon Command": 1,
		"Supply Depot": 2,
		Armory: 2,
		"Tank Factory": 1,
		Infirmary: 1,
		"Department Store": null,
	},
	"Dragon Command to Armory": {
		"Dragon Command": 1,
		"Supply Depot": 3,
		"Tank Factory": 1,
		Infirmary: 1,
		"Department Store": 1,
		Armory: null,
	},
	"Supply Depot to Infirmary": {
		"Supply Depot": 3,
		"Tank Factory": 3,
		Armory: 3,
		"Department Store": 3,
		"Dragon Command": 3,
		Infirmary: null,
	},
	"Supply Depot to Tank Factory": {
		"Supply Depot": 2,
		Armory: 3,
		"Department Store": 3,
		"Dragon Command": 3,
		Infirmary: 2,
		"Tank Factory": null,
	},
	"Supply Depot to Dragon Command": {
		"Supply Depot": 3,
		"Tank Factory": 3,
		Armory: 3,
		"Department Store": 2,
		Infirmary: 3,
		"Dragon Command": null,
	},
	"Supply Depot to Department Store": {
		"Supply Depot": 2,
		Armory: 2,
		"Tank Factory": 1,
		Infirmary: 3,
		"Dragon Command": 2,
		"Department Store": null,
	},
	"Supply Depot to Armory": {
		"Supply Depot": 3,
		"Tank Factory": 1,
		Infirmary: 3,
		"Dragon Command": 2,
		"Department Store": 1,
		Armory: null,
	},
	"Infirmary to Tank Factory": {
		Infirmary: 3,
		"Dragon Command": 2,
		"Department Store": 1,
		Armory: 1,
		"Supply Depot": 3,
		"Tank Factory": null,
	},
	"Infirmary to Supply Depot": {
		Infirmary: 3,
		"Dragon Command": 2,
		"Department Store": 1,
		Armory: 2,
		"Tank Factory": 2,
		"Supply Depot": null,
	},
	"Infirmary to Dragon Command": {
		Infirmary: 2,
		"Tank Factory": 2,
		"Supply Depot": 2,
		Armory: 2,
		"Department Store": 3,
		"Dragon Command": null,
	},
	"Infirmary to Department Store": {
		Infirmary: 3,
		"Dragon Command": 1,
		"Supply Depot": 3,
		"Tank Factory": 3,
		Armory: 3,
		"Department Store": null,
	},
	"Infirmary to Armory": {
		Infirmary: 2,
		"Tank Factory": 2,
		"Supply Depot": 1,
		"Dragon Command": 2,
		"Department Store": 1,
		Armory: null,
	},
	"Tank Factory to Infirmary": {
		"Tank Factory": 2,
		"Supply Depot": 2,
		Armory: 2,
		"Department Store": 3,
		"Dragon Command": 3,
		Infirmary: null,
	},
	"Tank Factory to Supply Depot": {
		"Tank Factory": 1,
		Infirmary: 3,
		"Dragon Command": 2,
		"Department Store": 1,
		Armory: 1,
		"Supply Depot": null,
	},
	"Tank Factory to Dragon Command": {
		"Tank Factory": 1,
		Infirmary: 1,
		"Department Store": 1,
		Armory: 1,
		"Supply Depot": 1,
		"Dragon Command": null,
	},
	"Tank Factory to Department Store": {
		"Tank Factory": 1,
		Infirmary: 3,
		"Dragon Command": 1,
		"Supply Depot": 2,
		Armory: 3,
		"Department Store": null,
	},
	"Tank Factory to Armory": {
		"Tank Factory": 1,
		Infirmary: 1,
		"Department Store": 3,
		"Dragon Command": 1,
		"Supply Depot": 2,
		Armory: null,
	},
} as const

export interface ValveSetting {
	readonly name: Location
	/** The pressure to set. The pink cylinder's own location has none. */
	readonly pressure: Option.Option<number>
}

/** Every valve's setting between two locations, or an empty list when no route joins them. */
export const valveSettings = (green: string, pink: string): ReadonlyArray<ValveSetting> =>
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
