// @vitest-environment happy-dom
import { it } from "@effect/vitest"
import { Array as Arr, Effect, Option, Predicate } from "effect"
import { Router } from "effect/ui"
import { HtmlLocator, HtmlPlay, Ssr } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { App } from "../../effect-ui/src/App"
import { DriveMap, MapEvent } from "../../effect-ui/src/map/drive-map"
import { MapPage } from "../../effect-ui/src/map/MapPage"
import { MAX_ZOOM, MIN_ZOOM } from "../../effect-ui/src/map/view"
import { AppRoute, isPage } from "../../effect-ui/src/routes"

const terminus = { mapId: "terminus", layerId: "terminus" } as const

const mars = { mapId: "astra-malorum", layerId: "mars" } as const

const markers = Locator.and(Locator.tag("button"), Locator.className("map-marker"))

const settled = (zoom: number) => MapEvent.Settled({ view: { centerX: 1024, centerY: 1024, zoom } })

describe("MapPage", () => {
	it.effect("every marker has a distinct name, and repeated names count from 1", () =>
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
		}).pipe(Effect.provide(TestHost.layer())),
	)

	it.effect("the page has one h1, and the map is a focusable region that explains its keys", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, terminus)

			yield* play.expect(Locator.tag("h1")).toHaveCount(1)

			yield* play.expect(HtmlLocator.role("region", { name: /Terminus/ })).toHaveAttributes({
				tabindex: "0",
				"aria-roledescription": "map",
				"aria-describedby": "map-keyboard-help",
			})

			yield* play.expect(Locator.attr("id", "map-keyboard-help")).toHaveText(/arrow keys/)
		}).pipe(Effect.provide(TestHost.layer())),
	)

	it.effect("the zoom buttons are enabled, except at the zoom limits", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, terminus)
			const zoomIn = HtmlLocator.role("button", { name: "Zoom in" })
			const zoomOut = HtmlLocator.role("button", { name: "Zoom out" })

			yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", false)
			yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", false)

			yield* play.mounted(DriveMap, settled(MIN_ZOOM))
			yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", "true")
			yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", false)

			yield* play.mounted(DriveMap, settled(MAX_ZOOM))
			yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", "true")
			yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", false)
		}).pipe(Effect.provide(TestHost.layer())),
	)

	it.effect("the layer switcher links each layer and marks the one on screen", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, mars)
			const main = HtmlLocator.role("link", { name: "Main Map" })
			const other = HtmlLocator.role("link", { name: "Mars" })

			yield* play
				.expect(main)
				.toHaveAttributes({ href: "/maps/astra-malorum", "aria-current": false })
			yield* play
				.expect(other)
				.toHaveAttributes({ href: "/maps/astra-malorum/mars", "aria-current": "page" })
		}).pipe(Effect.provide(TestHost.layer())),
	)

	it.effect("a map with one layer has no layer switcher", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, terminus)

			yield* play.expect(HtmlLocator.role("navigation", { name: "Map layers" })).toHaveCount(0)
		}).pipe(Effect.provide(TestHost.layer())),
	)
})

describe("server rendering", () => {
	it.effect("hydration adopts a map page, which ships no popup", () =>
		Effect.gen(function* () {
			const result = yield* Ssr.ssr(MapPage, mars)

			expect(result.html).not.toContain('id="map-marker-popup"')
		}).pipe(Effect.provide(TestHost.layer())),
	)

	it.effect("an unknown page is titled Not found", () =>
		Effect.gen(function* () {
			const route = Option.getOrThrow(AppRoute.parse("/nope"))
			const result = yield* Ssr.ssr(App, { route })

			expect(result.head.title).toBe("Not found | COD Zombies")
		}).pipe(Effect.provide([TestHost.layer(), Router.memory({ routes: AppRoute, url: "/nope" })])),
	)
})

describe("routes", () => {
	const pageAt = (path: string) =>
		Option.match(AppRoute.parse(path), { onNone: () => false, onSome: isPage })

	it("serves the home page and each map layer", () => {
		expect(pageAt("/")).toBe(true)
		expect(pageAt("/maps/terminus")).toBe(true)
		expect(pageAt("/maps/astra-malorum/mars")).toBe(true)
	})

	it("answers 404 for unknown maps and layers, and for a first layer under its own id", () => {
		expect(pageAt("/maps/nope")).toBe(false)
		expect(pageAt("/maps/terminus/nope")).toBe(false)
		expect(pageAt("/maps/astra-malorum/main-map")).toBe(false)
		expect(pageAt("/nope")).toBe(false)
	})
})
