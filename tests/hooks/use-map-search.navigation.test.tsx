/** @vitest-environment happy-dom */

import type { MapMarker } from "@/map-configs/markers"
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router"
import { Option, Predicate } from "effect"
import { act, useEffect } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, test } from "vite-plus/test"
import { useMapSearch } from "@/hooks/use-map-search"
import { parseSearch } from "@/utils/search-params"
import { StandardInteractiveMapSearchParamsSchema } from "@/utils/validation-schemas"

type MapSearchApi = ReturnType<typeof useMapSearch>

let root: Root | undefined

let api: MapSearchApi | undefined

afterEach(async () => {
	await act(async () => root?.unmount())
	root = undefined
	api = undefined
	document.body.innerHTML = ""
})

const markers = [marker("a"), marker("b"), marker("c"), marker("c")]

describe("useMapSearch navigation", () => {
	test("toggles excluded ids on and off", async () => {
		await open("")
		await run(map => map.toggleExclude("a"))
		expect(current()).toEqual({ include: [], exclude: ["a"], layer: undefined })
		await run(map => map.toggleExclude("b"))
		expect(current()).toEqual({ include: [], exclude: ["a", "b"], layer: undefined })
		await run(map => map.toggleExclude("a"))
		expect(current()).toEqual({ include: [], exclude: ["b"], layer: undefined })
	})

	test("removes a whole group when any of its ids are already listed", async () => {
		await open("?include=a&exclude=b")
		await run(map => map.toggleInclude(["a", "c"]))
		expect(current()).toEqual({ include: [], exclude: ["b"], layer: undefined })
		await run(map => map.toggleInclude(["a", "c"]))
		expect(current()).toEqual({ include: ["a", "c"], exclude: ["b"], layer: undefined })
		await run(map => map.toggleExclude(["b", "c"]))
		expect(current()).toEqual({ include: ["a", "c"], exclude: [], layer: undefined })
	})

	test("hides and shows every marker without touching the layer", async () => {
		await open("?include=a&layer=boss")
		await run(map => map.hideAll(markers))
		expect(current()).toEqual({ include: [], exclude: ["a", "b", "c"], layer: "boss" })
		await run(map => map.showAll())
		expect(current()).toEqual({ include: [], exclude: [], layer: "boss" })
	})

	test("sets and clears the layer without touching the filters", async () => {
		await open("?exclude=a")
		await run(map => map.updateLayer("boss"))
		expect(current()).toEqual({ include: [], exclude: ["a"], layer: "boss" })
		await run(map => map.updateLayer(undefined))
		expect(current()).toEqual({ include: [], exclude: ["a"], layer: undefined })
	})

	test("replaces an include list with the excluded complement", async () => {
		await open("?include=a&exclude=b")
		await run(map => map.convertIncludeToExclude(markers))
		expect(current()).toEqual({ include: [], exclude: ["b", "c"], layer: undefined })
	})

	test("leaves the filters alone when there is no include list to convert", async () => {
		await open("?exclude=b")
		await run(map => map.convertIncludeToExclude(markers))
		expect(current()).toEqual({ include: [], exclude: ["b"], layer: undefined })
	})

	test("replaces history instead of pushing", async () => {
		const router = await open("")
		await run(map => map.toggleExclude("a"))
		await run(map => map.showAll())
		expect(router.history.length).toBe(1)
	})
})

function Probe() {
	const value = useMapSearch()
	useEffect(() => {
		api = value
	})

	return null
}

describe("useMapSearch while a change is still loading", () => {
	test("keeps both of two quick toggles", async () => {
		const slow = await openSlow("")
		await run(map => map.toggleExclude("a"))
		expect(current().exclude).toEqual([])
		await run(map => map.toggleExclude("b"))
		await slow.finish()
		expect(current()).toEqual({ include: [], exclude: ["a", "b"], layer: undefined })
	})

	test("toggles on top of hiding or showing every marker", async () => {
		const slow = await openSlow("?exclude=c")
		await run(map => map.hideAll(markers))
		await run(map => map.toggleExclude("a"))
		await run(map => map.updateLayer("boss"))
		await slow.finish()
		expect(current()).toEqual({ include: [], exclude: ["b", "c"], layer: "boss" })
		await run(map => map.showAll())
		await run(map => map.toggleExclude("b"))
		expect(current()).toEqual({ include: [], exclude: ["b"], layer: "boss" })
	})

	test("toggles on top of a converted include list, which converts only once", async () => {
		const slow = await openSlow("?include=a")
		await run(map => map.convertIncludeToExclude(markers))
		await run(map => map.toggleExclude("b"))
		await run(map => map.convertIncludeToExclude(markers))
		await slow.finish()
		expect(current()).toEqual({ include: [], exclude: ["c"], layer: undefined })
	})
})

/** Opens the map, then holds every later change in its loader until `finish`. */
async function openSlow(search: string) {
	const gate = Promise.withResolvers<void>()
	let held = false
	await open(search, () => (held ? gate.promise : undefined))
	held = true

	return {
		finish: () =>
			act(async () => {
				held = false
				gate.resolve()
				await gate.promise
			}),
	}
}

async function open(search: string, loader: () => Promise<void> | undefined = () => undefined) {
	const rootRoute = createRootRoute()

	const mapRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/maps/$mapId",
		validateSearch: StandardInteractiveMapSearchParamsSchema,
		loaderDeps: ({ search }) => search,
		loader,
		component: Probe,
	})

	const router = createRouter({
		routeTree: rootRoute.addChildren([mapRoute]),
		history: createMemoryHistory({ initialEntries: [`/maps/terminus${search}`] }),
		parseSearch,
	})

	const container = document.createElement("div")
	document.body.appendChild(container)
	root = createRoot(container)
	await router.load()

	// SAFETY: the app registers its own router type; this one has the same map route and search schema.
	const ui = <RouterProvider router={router as never} />
	await act(async () => root?.render(ui))

	return router
}

async function run(action: (map: MapSearchApi) => void) {
	expect(api).toBeDefined()

	await act(async () => {
		if (Predicate.isNotUndefined(api)) action(api)
	})
}

function current() {
	return { include: api?.include, exclude: api?.exclude, layer: api?.layer }
}

function marker(id: string): MapMarker {
	return {
		id,
		title: id,
		description: "",
		category: "general",
		icon: Option.none(),
		locations: [{ x: 0, y: 0 }],
	}
}
