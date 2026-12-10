/** @vitest-environment happy-dom */

import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router"
import { act, type ComponentProps } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test"
import ZombieTooltip from "@/components/zombie-tooltip"

const router = createRouter({
	routeTree: createRootRoute(),
	history: createMemoryHistory(),
})

describe("ZombieTooltip", () => {
	let container: HTMLDivElement
	let root: Root

	beforeEach(() => {
		// A touch screen (no hover) gets the tap-to-open popover.
		vi.stubGlobal("matchMedia", (media: string) =>
			Object.assign(new EventTarget(), { matches: false, media, onchange: null }),
		)
		container = document.createElement("div")
		document.body.appendChild(container)
		root = createRoot(container)
	})

	afterEach(() => {
		act(() => root.unmount())
		container.remove()
	})

	const openTooltip = async (props: ComponentProps<typeof ZombieTooltip>) => {
		await act(async () =>
			root.render(
				<RouterContextProvider router={router}>
					<ZombieTooltip {...props} />
				</RouterContextProvider>,
			),
		)
		await act(async () => container.querySelector("button")?.click())

		return document.body.textContent
	}

	test("shows weaknesses from the zombie's first game by default", async () => {
		const text = await openTooltip({ zombieKey: "mangler" })

		// The Weaknesses row's value; textContent runs the label into it.
		expect(text).toContain("WeaknessesNone")
		expect(text).not.toContain("Napalm Burst")
	})

	test.each([
		["black-ops-3", "WeaknessesNone"],
		["black-ops-6", "Napalm Burst"],
	])("shows weaknesses for %s", async (game, expected) => {
		expect(await openTooltip({ zombieKey: "mangler", game })).toContain(expected)
	})
})
