import { BrowserKeyValueStore, BrowserStream } from "@effect/platform-browser"
import { Effect, Layer, Option, Schema, Stream } from "effect"
import { KeyValueStore } from "effect/persistence"
import { Command, Query } from "effect/ui"
import { decodeAotrtONumberString, ONumberSchema } from "@/data/solvers/aotrt-o-number"

export const AOTRT_O_NUMBER_STORAGE_KEY = "aotrt-o-number"

const storage =
	typeof window === "undefined"
		? KeyValueStore.layerMemory
		: BrowserKeyValueStore.layerSessionStorage

export class SavedAotrtONumber extends Query.StreamService<SavedAotrtONumber>()(
	"solvers/SavedAotrtONumber",
	{ success: Schema.Option(ONumberSchema), server: false, idleTimeToLive: 0 },
) {
	static readonly layerNoDeps = this.toLayer(
		Effect.gen(function* () {
			const store = yield* KeyValueStore.KeyValueStore

			const read = store.get(AOTRT_O_NUMBER_STORAGE_KEY).pipe(
				Effect.map(value =>
					Option.fromUndefinedOr(value).pipe(Option.flatMap(decodeAotrtONumberString)),
				),
				Effect.orElseSucceed(Option.none),
			)

			return () =>
				Stream.suspend(() =>
					typeof window === "undefined"
						? Stream.empty
						: BrowserStream.fromEventListenerWindow("storage").pipe(
								Stream.filter(event => event.key === AOTRT_O_NUMBER_STORAGE_KEY),
							),
				).pipe(
					Stream.prepend([undefined]),
					Stream.mapEffect(() => read),
					Stream.changes,
				)
		}),
	)

	static readonly layer = this.layerNoDeps.pipe(Layer.provide(storage))
}

export class SaveAotrtONumber extends Command.Service<SaveAotrtONumber>()(
	"solvers/SaveAotrtONumber",
	{ args: { oNumber: ONumberSchema }, invalidates: () => [SavedAotrtONumber] },
) {
	static readonly layerNoDeps = this.toLayer(
		Effect.gen(function* () {
			const store = yield* KeyValueStore.KeyValueStore

			return ({ oNumber }) =>
				store.set(AOTRT_O_NUMBER_STORAGE_KEY, String(oNumber)).pipe(Effect.ignore)
		}),
	)

	static readonly layer = this.layerNoDeps.pipe(Layer.provide(storage))
}
