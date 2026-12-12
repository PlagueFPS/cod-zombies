import {
	Array as Arr,
	Effect,
	Option,
	Predicate,
	Schema,
	SchemaGetter,
	String as Str,
} from "effect"
import { Route } from "effect/ui"

const decodeOldLink = Schema.decodeUnknownOption(
	Schema.fromJsonString(Schema.Array(Schema.Unknown)),
)

/** Older shared links hold the whole list as one JSON array. */
const fromOldLink = (value: string): ReadonlyArray<string> =>
	Str.startsWith("[")(value)
		? Option.match(decodeOldLink(value), {
				onNone: () => [value],
				onSome: Arr.map(item => (Predicate.isString(item) ? item : String(item))),
			})
		: [value]

/** A list of filter ids, one per repeated param: `?game=wwii&game=vanguard`. */
export const FilterIds = Schema.Array(Schema.String).pipe(
	Schema.decode({
		decode: SchemaGetter.transform(Arr.flatMap(fromOldLink)),
		encode: SchemaGetter.passthrough(),
	}),
	Schema.withDecodingDefaultKey(Effect.succeed([])),
)

const Page = Schema.Int.pipe(
	Schema.check(Schema.isGreaterThan(0)),
	Schema.withDecodingDefaultKey(Effect.succeed(1)),
)

const Sort = Schema.optional(Schema.String)

const ErrorMessage = Schema.String.pipe(
	Schema.withDecodingDefaultKey(Effect.succeed("Something went wrong. Please try again.")),
)

export const AppRoute = Route.union({
	Home: Route.make("/"),
	MainQuests: Route.make("/main-quests", {
		search: { page: Page, sort: Sort, game: FilterIds, time: FilterIds, difficulty: FilterIds },
	}),
	MainQuest: Route.make("/main-quests/:gameId/:mapId", {
		params: { gameId: Schema.String, mapId: Schema.String },
	}),
	SideQuests: Route.make("/side-quests", {
		search: { page: Page, sort: Sort, game: FilterIds, map: FilterIds },
	}),
	SideQuest: Route.make("/side-quests/:gameId/:mapId/:questId", {
		params: { gameId: Schema.String, mapId: Schema.String, questId: Schema.String },
	}),
	Relics: Route.make("/relics", {
		search: { page: Page, sort: Sort, map: FilterIds, type: FilterIds },
	}),
	Relic: Route.make("/relics/:gameId/:relicId", {
		params: { gameId: Schema.String, relicId: Schema.String },
	}),
	Bestiary: Route.make("/bestiary", {
		search: {
			page: Page,
			sort: Sort,
			game: FilterIds,
			map: FilterIds,
			type: FilterIds,
			speed: FilterIds,
			weakness: FilterIds,
		},
	}),
	Zombie: Route.make("/bestiary/:zombieId", { params: { zombieId: Schema.String } }),
	Maps: Route.make("/maps", { search: { game: FilterIds } }),
	Map: Route.make("/maps/:mapId", {
		params: { mapId: Schema.String },
		search: { include: FilterIds, exclude: FilterIds, layer: Schema.optional(Schema.String) },
	}),
	PrivacyPolicy: Route.make("/privacy-policy"),
	SubscribeSuccess: Route.make("/newsletter/subscribe/success"),
	SubscribeError: Route.make("/newsletter/subscribe/error", { search: { message: ErrorMessage } }),
	Unsubscribe: Route.make("/newsletter/unsubscribe"),
	UnsubscribeSuccess: Route.make("/newsletter/unsubscribe/success"),
	UnsubscribeError: Route.make("/newsletter/unsubscribe/error", {
		search: { message: ErrorMessage },
	}),
	NotFound: Route.make("/*"),
})

export type AppRoute = typeof AppRoute.Type
