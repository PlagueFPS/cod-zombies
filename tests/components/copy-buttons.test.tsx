/** @vitest-environment happy-dom */

import { Option } from "effect"
import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { toast } from "sonner"
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test"
import { CopyCodeButton } from "@/components/solver-primitives"
import WeaponBuildTooltip from "@/components/weapon-build-tooltip"

type ClipboardWriter = Pick<Clipboard, "writeText">

const failures: ReadonlyArray<readonly [string, ClipboardWriter | undefined]> = [
	["the Clipboard API is missing", undefined],
	["the browser denies the write", { writeText: () => Promise.reject(new Error("denied")) }],
]

describe("copy buttons", () => {
	let container: HTMLDivElement
	let root: Root

	beforeEach(() => {
		// A touch screen (no hover) gets the tap-to-open popover.
		vi.stubGlobal("matchMedia", (media: string) =>
			Object.assign(new EventTarget(), { matches: false, media, onchange: null }),
		)
		vi.spyOn(toast, "success")
		vi.spyOn(toast, "error")
		container = document.createElement("div")
		document.body.appendChild(container)
		root = createRoot(container)
	})

	afterEach(() => {
		act(() => root.unmount())
		container.remove()
		Reflect.deleteProperty(navigator, "clipboard")
		vi.restoreAllMocks()
	})

	const render = (ui: ReactNode) => act(async () => root.render(ui))

	const buttonText = () => container.querySelector("button")?.textContent

	test.each(failures)("solver button reports failure when %s", async (_, clipboard) => {
		setClipboard(clipboard)
		await render(<CopyCodeButton value="123" />)
		await click("Copy code")

		// The button shows the result itself; no toast.
		expect(buttonText()).toBe("Failed")
		expect(container.querySelector('[role="status"]')?.textContent).toBe("Couldn't copy")
		expect(toast.error).not.toHaveBeenCalled()
	})

	test("solver button shows Copied after a successful write", async () => {
		const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
		setClipboard({ writeText })
		await render(<CopyCodeButton value="123" />)
		await click("Copy code")

		expect(writeText).toHaveBeenCalledWith("123")
		expect(buttonText()).toBe("Copied")
		expect(container.querySelector('[role="status"]')?.textContent).toBe("Copied")
		expect(toast.error).not.toHaveBeenCalled()
	})

	test.each(failures)("weapon build reports failure when %s", async (_, clipboard) => {
		setClipboard(clipboard)
		await render(<WeaponBuildTooltip weaponBuildKey="ds20-mirage" />)
		await act(async () => container.querySelector("button")?.click())
		await click("Copy build code")

		// The button shows the result itself; no toast.
		expect(statusText()).toBe("Couldn't copy the build code")
		expect(toast.success).not.toHaveBeenCalled()
		expect(toast.error).not.toHaveBeenCalled()
	})

	test("weapon build confirms a successful write", async () => {
		const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
		setClipboard({ writeText })
		await render(<WeaponBuildTooltip weaponBuildKey="ds20-mirage" />)
		await act(async () => container.querySelector("button")?.click())
		await click("Copy build code")

		expect(writeText).toHaveBeenCalledWith("A05-AV3ET-NQL93-1")
		expect(statusText()).toBe("Build code copied")
		expect(toast.success).not.toHaveBeenCalled()
		expect(toast.error).not.toHaveBeenCalled()
	})
})

function setClipboard(clipboard: ClipboardWriter | undefined) {
	Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true })
}

function statusText() {
	return document.body.querySelector(
		'[data-slot="hover-card-content"] [role="status"], [data-slot="popover-content"] [role="status"]',
	)?.textContent
}

async function click(label: string) {
	const element = Option.getOrThrow(
		Option.fromNullishOr(document.body.querySelector(`[aria-label="${label}"]`)),
	)

	await act(async () =>
		element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })),
	)
}
