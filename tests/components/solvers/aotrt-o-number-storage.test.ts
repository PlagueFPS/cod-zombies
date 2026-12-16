/** @vitest-environment happy-dom */

import { layer } from "@effect/vitest"
import { Array as Arr, Effect, Layer, Option, Schema } from "effect"
import { KeyValueStore } from "effect/persistence"
import { AsyncResult } from "effect/reactivity"
import { Component, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { afterEach, expect } from "vite-plus/test"
import {
	AOTRT_O_NUMBER_STORAGE_KEY,
	SaveAotrtONumber,
	SavedAotrtONumber,
} from "@/components/solvers/aotrt-o-number-storage"
import { ONumberSchema } from "@/data/solvers/aotrt-o-number"
import { button } from "./reading"

const Message = UiSchema.TaggedEnum({ PressedSave: { oNumber: ONumberSchema } })

const SavedONumberViewNoDeps = Html.component({
	name: "SavedONumberView",
	model: Schema.Struct({}),
	message: Message,
	queries: { saved: { query: SavedAotrtONumber, args: () => ({}) } },
}).make({
	init: () => ({}),
	update: { PressedSave: ($, { oNumber }) => $.run(SaveAotrtONumber.make({ oNumber })) },
	view: h =>
		h.div(
			h.output
				.attr("role", "status")
				.children(
					Option.flatten(AsyncResult.value(h.queries.saved)).pipe(
						Option.match({ onNone: () => "None", onSome: String }),
					),
				),
			...Arr.map([4, 9] as const, oNumber =>
				h.button
					.attr("aria-label", `Save ${oNumber}`)
					.on("click", Message.PressedSave({ oNumber })),
			),
		),
})

const saved = HtmlLocator.role("status")

const memoryLayer = Layer.mergeAll(
	SavedAotrtONumber.layerNoDeps,
	SaveAotrtONumber.layerNoDeps,
).pipe(Layer.provideMerge(KeyValueStore.layerMemory), Layer.provideMerge(TestHost.layer()))

layer(memoryLayer, { buildPerTest: true })("SavedAotrtONumber over an in-memory store", it => {
	it.effect("reads None when nothing is stored", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(SavedONumberViewNoDeps, {})
			yield* play.expect(saved).toHaveText("None")
		}),
	)

	for (const stored of ["3", "nope"]) {
		it.effect(`reads None when the store holds "${stored}"`, () =>
			Effect.gen(function* () {
				const store = yield* KeyValueStore.KeyValueStore
				yield* store.set(AOTRT_O_NUMBER_STORAGE_KEY, stored)
				const play = yield* HtmlPlay.make(SavedONumberViewNoDeps, {})
				yield* play.expect(saved).toHaveText("None")
			}),
		)
	}

	it.effect("reads an O number already in the store", () =>
		Effect.gen(function* () {
			const store = yield* KeyValueStore.KeyValueStore
			yield* store.set(AOTRT_O_NUMBER_STORAGE_KEY, "11")
			const play = yield* HtmlPlay.make(SavedONumberViewNoDeps, {})
			yield* play.expect(saved).toHaveText("11")
		}),
	)

	it.effect("SaveAotrtONumber writes the store and refreshes every watcher", () =>
		Effect.gen(function* () {
			const store = yield* KeyValueStore.KeyValueStore
			const play = yield* HtmlPlay.make(SavedONumberViewNoDeps, {})
			yield* play.expect(saved).toHaveText("None")

			yield* play.click(button("Save 4"))
			const stored4 = yield* store.get(AOTRT_O_NUMBER_STORAGE_KEY)
			expect(stored4).toBe("4")
			yield* play.expect(saved).toHaveText("4")

			yield* play.click(button("Save 9"))
			const stored9 = yield* store.get(AOTRT_O_NUMBER_STORAGE_KEY)
			expect(stored9).toBe("9")
			yield* play.expect(saved).toHaveText("9")
			expect(sessionStorage.getItem(AOTRT_O_NUMBER_STORAGE_KEY)).toBeNull()
		}),
	)
})

const changedElsewhere = (key: string) => window.dispatchEvent(new StorageEvent("storage", { key }))

afterEach(() => {
	sessionStorage.removeItem(AOTRT_O_NUMBER_STORAGE_KEY)
})

const SavedONumberView = SavedONumberViewNoDeps.pipe(
	Component.provide([SavedAotrtONumber.layer, SaveAotrtONumber.layer]),
)

layer(TestHost.layer(), { buildPerTest: true })("SavedAotrtONumber in the browser", it => {
	it.effect("saves to session storage and follows saves from other tabs", () =>
		Effect.gen(function* () {
			sessionStorage.setItem(AOTRT_O_NUMBER_STORAGE_KEY, "2")
			const play = yield* HtmlPlay.make(SavedONumberView, {})
			yield* play.expect(saved).toHaveText("2")

			yield* play.click(button("Save 4"))
			expect(sessionStorage.getItem(AOTRT_O_NUMBER_STORAGE_KEY)).toBe("4")
			yield* play.expect(saved).toHaveText("4")

			sessionStorage.setItem(AOTRT_O_NUMBER_STORAGE_KEY, "11")
			changedElsewhere("other")
			yield* TestHost.settle
			yield* play.expect(saved).toHaveText("4")

			changedElsewhere(AOTRT_O_NUMBER_STORAGE_KEY)
			yield* TestHost.settle
			yield* play.expect(saved).toHaveText("11")
		}),
	)
})
