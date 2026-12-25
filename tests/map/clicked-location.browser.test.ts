import { layer } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { expect } from "vite-plus/test"
import { CLICKED_MAP } from "@/map/clicked-location"
import { ClickedLocation } from "@/map/ui/clicked-location"
import { useWorkingClipboard } from "../clipboard"
import { button, status } from "../locators"

const clickMap = (x: number, y: number) =>
	Effect.sync(() => document.dispatchEvent(new CustomEvent(CLICKED_MAP, { detail: { x, y } })))

layer(TestHost.layer(), { buildPerTest: true })("ClickedLocation", it => {
	it.effect("copies the last click as a map config writes it", () =>
		Effect.gen(function* () {
			const writeText = yield* useWorkingClipboard
			const play = yield* HtmlPlay.make(ClickedLocation, {})
			yield* clickMap(0.52449, 0.5)
			yield* play.expect(HtmlLocator.role("code")).toHaveText("{ x: 0.524, y: 0.500 }")
			yield* play.click(button("Copy"))
			yield* play.expect(button("Copied")).toExist()

			yield* clickMap(0.1, 0.2)
			yield* play.expect(HtmlLocator.role("code")).toHaveText("{ x: 0.100, y: 0.200 }")
			yield* play.click(button("Copy"))
			expect(writeText.mock.calls).toEqual([["{ x: 0.524, y: 0.500 }"], ["{ x: 0.100, y: 0.200 }"]])

			yield* play.click(button("Close"))
			yield* play.expect(status).toHaveText("")
		}),
	)
})
