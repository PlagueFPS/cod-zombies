// @vitest-environment happy-dom
import { it } from "@effect/vitest"
import { Array as Arr, Effect, Layer, Option, Predicate, String as Str } from "effect"
import { Router } from "effect/ui"
import { HtmlLocator, HtmlPlay, Ssr } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { describe, expect } from "vite-plus/test"
import { App } from "../../effect-ui/src/App"
import { DriveMap, MapEvent } from "../../effect-ui/src/map/drive-map"
import { MapPage } from "../../effect-ui/src/map/MapPage"
import { MapId, layerOf, loadMap } from "../../effect-ui/src/map/maps"
import { placesOf } from "../../effect-ui/src/map/places"
import { AppRoute, MapRoute, isPage, layerOfRoute } from "../../effect-ui/src/routes"

// Pages load their map's markers first. Tests read them directly.
await Promise.all(Arr.map(MapId.literals, loadMap))

/** MapPage's props for a URL, as App passes them. */
const pageAt = (url: string) => {
	const route = Option.getOrThrow(AppRoute.parse(url))
	const ref = Option.getOrThrow(layerOfRoute(route))

	if (!MapRoute.guards.Map(route) && !MapRoute.guards.MapLayer(route)) throw new Error(url)

	return { route, layerId: ref.layerId }
}

const terminus = pageAt("/maps/terminus")

const terminusRef = { mapId: "terminus", layerId: terminus.layerId } as const

const mars = pageAt("/maps/astra-malorum/mars")

// Marker and cluster buttons. Area names are buttons too, named by their text.
const markers = Locator.and(
	Locator.and(Locator.tag("button"), Locator.className("map-marker")),
	Locator.not(Locator.className("map-label")),
)

const clusters = Locator.className("map-cluster")

const namesOf = (nodes: ReadonlyArray<TestHost.TestNode>) =>
	Arr.map(nodes, node =>
		Predicate.isTagged(node, "Element") ? (node.attrs["aria-label"] ?? "") : "",
	)

/** A page on its own, with a Router at its URL for the filters it writes. */
const pageLayer = (url: string) =>
	Layer.mergeAll(TestHost.layer(), Router.memory({ routes: AppRoute, url }))

// Test layers have no tiles, so they zoom in only to 0. This screen fits the whole map at -2.
const MIN = -2

const MAX = 0

const settled = (zoom: number) =>
	MapEvent.Settled({ view: { centerX: 1024, centerY: 1024, zoom }, minZoom: MIN })

describe("MapPage", () => {
	it.effect("every marker and cluster has a distinct name", () =>
		Effect.gen(function* () {
			localStorage.setItem("map-settings", '{"groupMarkers":true}')
			const play = yield* HtmlPlay.make(MapPage, terminus)

			yield* play.mounted(DriveMap, settled(MIN))
			const names = namesOf(play.root.all(markers))

			localStorage.clear()
			expect(play.root.all(clusters).length).toBeGreaterThan(0)
			expect(new Set(names).size).toBe(names.length)
		}).pipe(Effect.provide(pageLayer("/maps/terminus"))),
	)

	it.effect("at full zoom no marker is grouped, and repeated names count from 1", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, terminus)

			yield* play.mounted(DriveMap, settled(MAX))
			const names = namesOf(play.root.all(markers))

			expect(play.root.all(clusters)).toHaveLength(0)
			expect(names.length).toBeGreaterThan(0)
			expect(new Set(names).size).toBe(names.length)

			for (const name of names) {
				const match = /^(.*) \(\d+ of (\d+)\)$/.exec(name)

				if (match === null) continue

				for (let n = 1; n <= Number(match[2]); n++)
					expect(names).toContain(`${match[1]} (${n} of ${match[2]})`)
			}
		}).pipe(Effect.provide(pageLayer("/maps/terminus"))),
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
		}).pipe(Effect.provide(pageLayer("/maps/terminus"))),
	)

	it.effect("the map starts whole, and the zoom buttons stop at its limits", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, terminus)
			const zoomIn = HtmlLocator.role("button", { name: "Zoom in" })
			const zoomOut = HtmlLocator.role("button", { name: "Zoom out" })

			yield* play.expect(Locator.text("Whole map")).toHaveCount(1)
			yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", false)
			yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", "true")

			yield* play.mounted(DriveMap, settled(-1))
			yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", false)
			yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", false)

			yield* play.mounted(DriveMap, settled(MIN))
			yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", "true")
			yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", false)

			yield* play.mounted(DriveMap, settled(MAX))
			yield* play.expect(zoomIn).toHaveAttribute("aria-disabled", "true")
			yield* play.expect(zoomOut).toHaveAttribute("aria-disabled", false)
		}).pipe(Effect.provide(pageLayer("/maps/terminus"))),
	)

	it.effect("the layer switcher links each layer and marks the one on screen", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, mars)
			const main = HtmlLocator.role("link", { name: "Main" })
			const other = HtmlLocator.role("link", { name: "Mars" })

			yield* play
				.expect(main)
				.toHaveAttributes({ href: "/maps/astra-malorum", "aria-current": false })
			yield* play
				.expect(other)
				.toHaveAttributes({ href: "/maps/astra-malorum/mars", "aria-current": "page" })
		}).pipe(Effect.provide(pageLayer("/maps/astra-malorum/mars"))),
	)

	it.effect("a map with one layer has no layer switcher", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, pageAt("/maps/ashes-of-the-damned"))

			yield* play.expect(HtmlLocator.role("navigation", { name: "Layers" })).toHaveCount(0)
		}).pipe(Effect.provide(pageLayer("/maps/ashes-of-the-damned"))),
	)

	it.effect("the layer switcher lists all 11 layers of Reckoning in the sidebar", () =>
		Effect.gen(function* () {
			const url = "/maps/reckoning/t2-teleportation-lab"
			const play = yield* HtmlPlay.make(MapPage, pageAt(url))
			const layers = HtmlLocator.role("navigation", { name: "Layers" })

			yield* play.expect(Locator.inside(layers, HtmlLocator.role("link"))).toHaveCount(11)
			yield* play
				.expect(HtmlLocator.role("link", { name: "T2 Teleportation Lab" }))
				.toHaveAttribute("aria-current", "page")
		}).pipe(Effect.provide(pageLayer("/maps/reckoning/t2-teleportation-lab"))),
	)
})

describe("server rendering", () => {
	it.effect("hydration adopts a map page, which ships no popup", () =>
		Effect.gen(function* () {
			const result = yield* Ssr.ssr(MapPage, mars)

			expect(result.html).not.toContain('id="map-marker-popup"')
		}).pipe(Effect.provide(pageLayer("/maps/astra-malorum/mars"))),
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
		expect(pageAt("/maps/astra-malorum/main")).toBe(false)
		expect(pageAt("/nope")).toBe(false)
	})
})

describe("filters in the URL", () => {
	const app = (url: string) =>
		Layer.mergeAll(TestHost.layer(), Router.memory({ routes: AppRoute, url }))

	const perkSwitch = HtmlLocator.role("switch", { name: /^Perk/ })

	const perks = Locator.and(
		markers,
		Locator.attr(
			"aria-label",
			/Juggernog|Speed Cola|Quick Revive|Stamin-Up|Deadshot|PhD|Elemental Pop|Mule Kick|Der Wunderfizz/,
		),
	)

	const urlOf = Effect.gen(function* () {
		const router = yield* Router.Router

		return router.location().url
	})

	it.effect("a switch hides its markers and writes the filter to the URL", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute))

			yield* play.mounted(DriveMap, settled(MAX))
			yield* play.expect(perkSwitch).toHaveAttribute("aria-checked", "true")
			expect(play.root.all(perks).length).toBeGreaterThan(0)

			yield* play.click(perkSwitch)
			yield* play.expect(perkSwitch).toHaveAttribute("aria-checked", "false")
			expect(play.root.all(perks)).toHaveLength(0)
			const filtered = yield* urlOf

			expect(filtered).toBe("/maps/terminus?exclude=perk")

			yield* play.click(perkSwitch)
			const cleared = yield* urlOf

			expect(cleared).toBe("/maps/terminus")
		}).pipe(Effect.provide(app("/maps/terminus"))),
	)

	it.effect("hiding most markers lists the ones that show instead", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute))

			yield* play.click("Hide all")
			expect(play.root.all(markers)).toHaveLength(0)
			yield* play.click(perkSwitch)
			const included = yield* urlOf

			expect(included).toBe("/maps/terminus?include=perk")

			yield* play.click("Show all")
			const cleared = yield* urlOf

			expect(cleared).toBe("/maps/terminus")
		}).pipe(Effect.provide(app("/maps/terminus"))),
	)

	it.effect("a shared link opens with its markers hidden", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute))

			yield* play.mounted(DriveMap, settled(MAX))
			yield* play.expect(perkSwitch).toHaveAttribute("aria-checked", "false")
			expect(play.root.all(perks)).toHaveLength(0)
		}).pipe(Effect.provide(app("/maps/terminus?exclude=perk"))),
	)

	it.effect("a link from the old site, with a JSON list, still opens filtered", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute))

			yield* play.expect(perkSwitch).toHaveAttribute("aria-checked", "false")
		}).pipe(Effect.provide(app(`/maps/terminus?exclude=${encodeURIComponent('["perk"]')}`))),
	)

	it.effect("the layer links keep the filters", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(App, Router.props(AppRoute))

			yield* play
				.expect(HtmlLocator.role("link", { name: "Mars" }))
				.toHaveAttribute("href", "/maps/astra-malorum/mars?exclude=perk")
		}).pipe(Effect.provide(app("/maps/astra-malorum?exclude=perk"))),
	)

	it.effect("the server renders a filtered link, and hydration adopts it", () =>
		Effect.gen(function* () {
			const route = Option.getOrThrow(AppRoute.parse("/maps/terminus?exclude=perk"))
			const result = yield* Ssr.ssr(App, { route })

			// Every switch is on but the one the link turned off.
			expect(Str.split('aria-checked="false"')(result.html)).toHaveLength(2)
		}).pipe(Effect.provide(app("/maps/terminus?exclude=perk"))),
	)
})

describe("areas", () => {
	it.effect("an area's name zooms to the box around every marker in it", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(MapPage, terminus)
			const label = Locator.and(Locator.className("map-label"), Locator.text("Holding Cells"))
			const [node] = play.root.all(label)
			const box = Predicate.isTagged(node, "Element") ? node.attrs["data-map-box"] : undefined
			const bounds = Arr.map(Str.split(",")(box ?? ""), Number)
			const edge = (i: number) => bounds[i] ?? Number.NaN
			const members = Arr.filter(placesOf(layerOf(terminusRef)), p => p.area === "holding-cells")

			expect(node).toMatchObject({ tag: "button", attrs: { "data-map-action": "fit" } })
			expect(members.length).toBeGreaterThan(0)

			for (const place of members) {
				expect(place.x * 2048).toBeGreaterThanOrEqual(edge(0))
				expect(place.x * 2048).toBeLessThanOrEqual(edge(2))
				expect(place.y * 2048).toBeGreaterThanOrEqual(edge(1))
				expect(place.y * 2048).toBeLessThanOrEqual(edge(3))
			}
		}).pipe(Effect.provide(pageLayer("/maps/terminus"))),
	)
})

describe("settings", () => {
	it.effect("grouping is off until the reader turns it on", () =>
		Effect.gen(function* () {
			localStorage.clear()
			const play = yield* HtmlPlay.make(MapPage, terminus)

			yield* play.mounted(DriveMap, settled(MIN))
			expect(play.root.all(clusters)).toHaveLength(0)
			yield* play.click(HtmlLocator.role("button", { name: "Map settings" }))
			yield* play.click(HtmlLocator.role("switch", { name: "Group nearby markers" }))
			expect(play.root.all(clusters).length).toBeGreaterThan(0)
			expect(localStorage.getItem("map-settings")).toContain('"groupMarkers":true')
			localStorage.clear()
		}).pipe(Effect.provide(pageLayer("/maps/terminus"))),
	)
})
