// @vitest-environment happy-dom
import { Array as Arr, Effect, Predicate } from "effect"
import { TestClock } from "effect/testing"
import { HtmlLocator, HtmlPlay, Ssr } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { describe, expect, test } from "vite-plus/test"
import { DriveMap, MapEvent } from "../../effect-ui/src/map/drive-map"
import { MapPage } from "../../effect-ui/src/map/MapPage"
import { MAX_ZOOM, MIN_ZOOM } from "../../effect-ui/src/map/view"

const terminus = { mapId: "terminus", layerId: "terminus" } as const

const markers = Locator.and(Locator.tag("button"), Locator.className("map-marker"))

const run = <A, E>(effect: Effect.Effect<A, E, TestHost.TestHost | import("effect").Scope.Scope>) =>
	effect.pipe(Effect.scoped, Effect.provide(TestHost.layer()), Effect.runPromise)

describe("MapPage", () => {
	test("every marker has a distinct name, and repeated names count from 1", () =>
		run(
			Effect.gen(function* () {
				const play = yield* HtmlPlay.make(MapPage, terminus)

				const names = Arr.map(play.root.all(markers), node =>
					Predicate.isTagged(node, "Element") ? (node.attrs["aria-label"] ?? "") : "",
				)

				expect(names.length).toBeGreaterThan(0)
				expect(new Set(names).size).toBe(names.length)

				for (const name of names) {
					const match = /^(.*) \(\d+ of (\d+)\)$/.exec(name)

					if (match === null) continue

					for (let n = 1; n <= Number(match[2]); n++)
						expect(names).toContain(`${match[1]} (${n} of ${match[2]})`)
				}
			}),
		))

	test("the page has one h1, and the map is a region that explains its keys", () =>
		run(
			Effect.gen(function* () {
				const play = yield* HtmlPlay.make(MapPage, terminus)

				yield* play.expect(Locator.tag("h1")).toHaveCount(1)

				yield* play.expect(HtmlLocator.role("region", { name: /Terminus/ })).toHaveAttributes({
					"aria-roledescription": "map",
					"aria-describedby": "map-keyboard-help",
				})

				yield* play.expect(Locator.attr("id", "map-keyboard-help")).toHaveText(/arrow keys/)
			}),
		))

	test("the zoom buttons are disabled at the zoom limits", () =>
		run(
			Effect.gen(function* () {
				const play = yield* HtmlPlay.make(MapPage, terminus)
				const zoomIn = HtmlLocator.role("button", { name: "Zoom in" })
				const zoomOut = HtmlLocator.role("button", { name: "Zoom out" })

				yield* play.mounted(
					DriveMap,
					MapEvent.Settled({ view: { centerX: 1024, centerY: 1024, zoom: MIN_ZOOM } }),
				)
				yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", "true")
				yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", false)

				yield* play.mounted(
					DriveMap,
					MapEvent.Settled({ view: { centerX: 1024, centerY: 1024, zoom: MAX_ZOOM } }),
				)
				yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", "true")
				yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", false)
			}),
		))

	test("the layer switcher marks the layer on screen", () =>
		run(
			Effect.gen(function* () {
				const play = yield* HtmlPlay.make(MapPage, { mapId: "astra-malorum", layerId: "mars" })

				yield* play
					.expect(HtmlLocator.role("link", { name: "Mars" }))
					.toHaveAttribute("aria-current", "page")
				yield* play
					.expect(HtmlLocator.role("link", { name: "Main Map" }))
					.toHaveAttribute("aria-current", false)
			}),
		))

	test("hydration adopts the server's page, which ships no popup", () =>
		run(
			Effect.gen(function* () {
				const result = yield* Ssr.ssr(MapPage, terminus).pipe(Effect.provide(TestClock.layer()))

				expect(result.html).not.toContain('id="map-marker-popup"')
			}),
		))
})
