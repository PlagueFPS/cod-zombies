/** @vitest-environment happy-dom */

import { layer } from "@effect/vitest"
import { Array as Arr, Effect } from "effect"
import { Mount } from "effect/ui"
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { afterEach, beforeEach, expect, vi } from "vite-plus/test"
import { HoldPage, TableOfContents } from "@/guides/table-of-contents"

const headings = [
	{ level: 2, text: "Perks", id: "perks" },
	{ level: 3, text: "Juggernog", id: "juggernog" },
	{ level: 2, text: "Wonder Weapons", id: "wonder-weapons" },
] as const

const current = Locator.attr("aria-current", "location")

const progressBars = HtmlLocator.role("progressbar", { name: "Guide progress" })

const panelToggle = HtmlLocator.role("button", { name: /^Introduction/ })

const GUIDE_HEIGHT = 2800

const VIEWPORT_HEIGHT = 800

const TALL_VIEWPORT_HEIGHT = 1800

const frames = new Map<number, FrameRequestCallback>()

let nextFrame = 1

const flushFrames = () => {
	const due = Arr.fromIterable(frames.values())
	frames.clear()

	for (const callback of due) callback(performance.now())
}

const headingTops = new Map<string, number>()

const measured = vi.fn<(id: string) => void>()

const layOutGuide = (scrollHeight: number) => {
	const body = document.createElement("div")
	body.id = "body"
	Object.defineProperty(body, "scrollHeight", { value: scrollHeight, configurable: true })

	for (const { id } of headings) {
		const heading = document.createElement("h2")
		heading.id = id
		heading.getBoundingClientRect = () => {
			measured(id)

			return DOMRect.fromRect({ y: headingTops.get(id) ?? 0, height: 32 })
		}

		body.append(heading)
	}

	document.body.append(body)
}

const scrollTo = Effect.fnUntraced(function* (y: number, event: "scroll" | "resize" = "scroll") {
	window.scrollTo(0, y)
	window.dispatchEvent(new Event(event))
	yield* TestHost.settle
	flushFrames()
})

beforeEach(() => {
	vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
		const id = nextFrame++
		frames.set(id, callback)

		return id
	})
	vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id))
	window.innerHeight = VIEWPORT_HEIGHT
})

afterEach(() => {
	frames.clear()
	headingTops.clear()
	measured.mockReset()
	window.scrollTo(0, 0)
	Reflect.set(window, "innerHeight", null)
})

layer(TestHost.layer(), { buildPerTest: true })("TableOfContents", it => {
	const progressOf = (play: { readonly root: { readonly container: Locator.Node } }) =>
		Arr.map(Locator.all(play.root.container, progressBars), bar => bar.attrs?.["aria-valuenow"])

	it.effect("marks the heading above the reading line and the progress as the page scrolls", () =>
		Effect.gen(function* () {
			headingTops.set("perks", 400).set("juggernog", 900).set("wonder-weapons", 1600)
			layOutGuide(GUIDE_HEIGHT)
			const play = yield* HtmlPlay.make(TableOfContents, { headings })

			yield* play.expect(current).toBeAbsent()
			expect(progressOf(play)).toEqual(["0", "0"])

			headingTops.set("perks", 100).set("juggernog", 600).set("wonder-weapons", 1300)
			yield* scrollTo(500)
			yield* play.expect(current).toHaveText("Perks")
			expect(progressOf(play)).toEqual(["25", "25"])

			headingTops.set("perks", -800).set("juggernog", -300).set("wonder-weapons", 150)
			yield* scrollTo(1500)
			yield* play.expect(current).toHaveText("Wonder Weapons")
			expect(progressOf(play)).toEqual(["75", "75"])

			headingTops.set("perks", -100).set("juggernog", 400).set("wonder-weapons", 1100)
			yield* scrollTo(700)
			yield* play.expect(current).toHaveText("Perks")
			expect(progressOf(play)).toEqual(["35", "35"])
		}),
	)

	it.effect("reads the position again when the window is resized", () =>
		Effect.gen(function* () {
			headingTops.set("perks", 300).set("juggernog", 900).set("wonder-weapons", 1600)
			layOutGuide(GUIDE_HEIGHT)
			window.scrollTo(0, 500)
			const play = yield* HtmlPlay.make(TableOfContents, { headings })

			yield* play.expect(current).toBeAbsent()
			expect(progressOf(play)).toEqual(["25", "25"])

			window.innerHeight = TALL_VIEWPORT_HEIGHT
			yield* scrollTo(500, "resize")
			yield* play.expect(current).toHaveText("Perks")
			expect(progressOf(play)).toEqual(["50", "50"])
		}),
	)

	it.effect("reads a burst of scrolls once, on the next frame", () =>
		Effect.gen(function* () {
			headingTops.set("perks", 300).set("juggernog", 900).set("wonder-weapons", 1600)
			layOutGuide(GUIDE_HEIGHT)
			const play = yield* HtmlPlay.make(TableOfContents, { headings })
			yield* play.expect(current).toBeAbsent()

			headingTops.set("perks", 100)

			for (const y of [100, 200, 300]) {
				window.scrollTo(0, y)
				window.dispatchEvent(new Event("scroll"))
			}

			yield* TestHost.settle
			expect(frames.size).toBe(1)

			measured.mockClear()
			flushFrames()
			yield* play.expect(current).toHaveText("Perks")
			expect(progressOf(play)).toEqual(["15", "15"])
			expect(measured).toHaveBeenCalledTimes(headings.length)
			expect(frames.size).toBe(0)
		}),
	)

	it.effect("sheadingTops reading the page once it is gone", () =>
		Effect.gen(function* () {
			headingTops.set("perks", 100).set("juggernog", 900).set("wonder-weapons", 1600)
			layOutGuide(GUIDE_HEIGHT)

			yield* Effect.scoped(
				Effect.gen(function* () {
					const play = yield* HtmlPlay.make(TableOfContents, { headings })
					yield* play.expect(current).toHaveText("Perks")
					window.dispatchEvent(new Event("scroll"))
					yield* TestHost.settle
					expect(frames.size).toBe(1)
				}),
			)

			expect(frames.size).toBe(0)
			measured.mockClear()
			flushFrames()
			yield* scrollTo(1000)
			yield* scrollTo(0, "resize")
			expect(measured).not.toHaveBeenCalled()
		}),
	)

	it.effect("holds the page still while the narrow-screen panel is open", () =>
		Effect.gen(function* () {
			headingTops.set("perks", 400).set("juggernog", 900).set("wonder-weapons", 1600)
			layOutGuide(GUIDE_HEIGHT)
			const { host } = yield* TestHost.TestHost
			const holdsPage = () => Arr.some(host.mounts(), ({ mount }) => mount.name === "HoldPage")
			const play = yield* HtmlPlay.make(TableOfContents, { headings })

			expect(holdsPage()).toBe(false)
			yield* play.click(panelToggle)
			expect(holdsPage()).toBe(true)
			yield* play.click(panelToggle)
			expect(holdsPage()).toBe(false)
		}),
	)

	it.effect("hides the page's scrollbar while held and restores the page's own style after", () =>
		Effect.gen(function* () {
			const html = document.documentElement
			html.style.overflow = "auto"
			html.style.paddingRight = "3px"
			Object.defineProperty(html, "clientWidth", {
				value: window.innerWidth - 15,
				configurable: true,
			})

			yield* Effect.scoped(
				Effect.gen(function* () {
					yield* Effect.forkScoped(
						Mount.run(HoldPage, { node: html, args: {}, send: () => Effect.void }),
					)
					yield* Effect.yieldNow
					expect(html.style.overflow).toBe("hidden")
					expect(html.style.paddingRight).toBe("15px")
				}),
			)

			expect(html.style.overflow).toBe("auto")
			expect(html.style.paddingRight).toBe("3px")
			Reflect.deleteProperty(html, "clientWidth")
			html.removeAttribute("style")
		}),
	)
})
