/** @vitest-environment happy-dom */

import { HotkeysProvider } from "@tanstack/react-hotkeys"
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
	useSearch,
} from "@tanstack/react-router"
import { Schema } from "effect"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, test } from "vite-plus/test"
import { GridPagination } from "@/components/grid-pagination"
import { TooltipProvider } from "@/components/ui/tooltip"
import { parseSearch } from "@/utils/search-params"

let root: Root | undefined

afterEach(async () => {
	await act(async () => root?.unmount())
	root = undefined
	document.body.innerHTML = ""
})

describe("GridPagination keyboard navigation", () => {
	test("navigates to next and previous pages with ArrowRight and ArrowLeft while preserving search params", async () => {
		const router = await renderPagination({
			initialUrl: "/main-quests/?page=2&game=bo6",
			totalCount: 36,
		})

		await pressKey("ArrowRight")
		expect(router.state.location.search).toEqual({ page: 3, game: "bo6" })

		await pressKey("ArrowLeft")
		expect(router.state.location.search).toEqual({ page: 2, game: "bo6" })
	})

	test("does not navigate past the first or last page", async () => {
		const router = await renderPagination({ initialUrl: "/main-quests/?page=1", totalCount: 24 })

		const leftOnFirst = await pressKey("ArrowLeft")
		expect(router.state.location.search).toEqual({ page: 1 })
		expect(leftOnFirst.defaultPrevented).toBe(false)

		await pressKey("ArrowRight")
		expect(router.state.location.search).toEqual({ page: 2 })

		const rightOnLast = await pressKey("ArrowRight")
		expect(router.state.location.search).toEqual({ page: 2 })
		expect(rightOnLast.defaultPrevented).toBe(false)
	})

	test("advances only once per key press when held until released", async () => {
		const router = await renderPagination({ initialUrl: "/main-quests/?page=1", totalCount: 48 })

		await dispatchKey("keydown", "ArrowRight")
		await dispatchKey("keydown", "ArrowRight", { repeat: true })
		expect(router.state.location.search).toEqual({ page: 2 })

		await dispatchKey("keyup", "ArrowRight")
		await dispatchKey("keydown", "ArrowRight")
		expect(router.state.location.search).toEqual({ page: 3 })
	})

	test("ignores arrow keys when typing in an input", async () => {
		const router = await renderPagination({ initialUrl: "/main-quests/?page=2", totalCount: 36 })
		const input = document.createElement("input")
		document.body.appendChild(input)
		input.focus()

		const event = await pressKey("ArrowRight", input)
		expect(router.state.location.search).toEqual({ page: 2 })
		expect(event.defaultPrevented).toBe(false)
	})

	test("ignores arrow keys while a dialog is open, but allows them when the dialog is closed", async () => {
		const router = await renderPagination({ initialUrl: "/main-quests/?page=2", totalCount: 36 })
		const dialog = document.createElement("div")
		dialog.setAttribute("role", "dialog")
		document.body.appendChild(dialog)

		const blocked = await pressKey("ArrowRight")
		expect(router.state.location.search).toEqual({ page: 2 })
		expect(blocked.defaultPrevented).toBe(false)

		dialog.setAttribute("data-closed", "")
		const allowed = await pressKey("ArrowRight")
		expect(router.state.location.search).toEqual({ page: 3 })
		expect(allowed.defaultPrevented).toBe(true)
	})

	test("ignores arrow keys inside interactive widgets that own arrow navigation", async () => {
		const router = await renderPagination({ initialUrl: "/main-quests/?page=2", totalCount: 36 })
		const listbox = document.createElement("div")
		listbox.setAttribute("role", "listbox")
		const option = document.createElement("button")
		listbox.appendChild(option)
		document.body.appendChild(listbox)
		option.focus()

		const event = await pressKey("ArrowRight", option)
		expect(router.state.location.search).toEqual({ page: 2 })
		expect(event.defaultPrevented).toBe(false)
	})

	test("ignores events already handled by another listener", async () => {
		const router = await renderPagination({ initialUrl: "/main-quests/?page=2", totalCount: 36 })
		const target = document.createElement("div")
		document.body.appendChild(target)
		target.addEventListener("keydown", e => e.preventDefault(), { once: true })

		await pressKey("ArrowRight", target)
		expect(router.state.location.search).toEqual({ page: 2 })
	})

	test("renders nothing and ignores arrow keys when totalCount is 0", async () => {
		const router = await renderPagination({ initialUrl: "/main-quests/?page=1", totalCount: 0 })

		expect(document.querySelector('[data-slot="button-group"]')).toBeNull()
		const event = await pressKey("ArrowRight")
		expect(router.state.location.search).toEqual({ page: 1 })
		expect(event.defaultPrevented).toBe(false)
	})
})

const TestSearchSchema = Schema.toStandardSchemaV1(
	Schema.Struct({
		page: Schema.optional(Schema.Finite),
		game: Schema.optional(Schema.String),
	}),
)

async function renderPagination({
	initialUrl,
	totalCount,
	pageSize = 12,
}: {
	initialUrl: string
	totalCount: number
	pageSize?: number
}) {
	const rootRoute = createRootRoute()

	const listRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/main-quests/",
		validateSearch: TestSearchSchema,
		component: function Page() {
			const { page } = useSearch({ from: "/main-quests/" })

			return (
				<GridPagination
					from="/main-quests/"
					page={page ?? 1}
					totalCount={totalCount}
					pageSize={pageSize}
				/>
			)
		},
	})

	const router = createRouter({
		routeTree: rootRoute.addChildren([listRoute]),
		history: createMemoryHistory({ initialEntries: [initialUrl] }),
		parseSearch,
	})

	const container = document.createElement("div")
	document.body.appendChild(container)
	root = createRoot(container)
	await router.load()

	// SAFETY: test router mirrors the /main-quests/ route used by GridPagination.
	const ui = (
		<HotkeysProvider>
			<TooltipProvider>
				<RouterProvider router={router as never} />
			</TooltipProvider>
		</HotkeysProvider>
	)

	await act(async () => root?.render(ui))

	return router
}

async function dispatchKey(
	type: "keydown" | "keyup",
	key: string,
	init: KeyboardEventInit = {},
	target: EventTarget = document,
) {
	const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...init })
	await act(async () => {
		target.dispatchEvent(event)
	})

	return event
}

async function pressKey(key: string, target: EventTarget = document) {
	const event = await dispatchKey("keydown", key, {}, target)
	await dispatchKey("keyup", key, {}, target)

	return event
}
