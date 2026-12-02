/** @vitest-environment happy-dom */

import { Array as Arr, Option } from "effect"
import { act, type ReactNode, useState } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, describe, expect, test } from "vite-plus/test"
import FrozenDawnPillarSolver from "@/components/frozen-dawn-pillar-solver"
import GKValve from "@/components/gk-valve"
import KowakujoPuzzleSolver from "@/components/kowakujo-puzzle-solver"
import ReckoningCode from "@/components/reckoning-code"
import ShadowedThroneStatueSolver from "@/components/shadowed-throne-statue-solver"
import ShatteredVeilCode from "@/components/shattered-veil-chalkboard-code"
import { SolverNumberInput } from "@/components/solver-primitives"
import TerminusCode from "@/components/terminus-code"

let container: HTMLDivElement | undefined

let root: Root | undefined

afterEach(() => {
	act(() => {
		root?.unmount()
	})
	root = undefined
	container?.remove()
	container = undefined
})

describe("FrozenDawnPillarSolver", () => {
	test("prompts until a block is turned, then lists the shots", async () => {
		await render(<FrozenDawnPillarSolver />)

		expect(text()).toContain("Set the blocks to their in-game facings.")
		expect(findButton("Reset")).toBeUndefined()

		await click("Block A, facing front")
		expect(findButton("Block A, facing right")).toBeDefined()
		expect(text()).toContain("Solution")
		expect(text()).toMatch(/Shoot [A-D]\d×/)
		expect(findButton("Copy shot counts")).toBeDefined()
	})

	test("reports a full rotation as already solved and resets to the prompt", async () => {
		await render(<FrozenDawnPillarSolver />)

		for (const facing of ["front", "right", "back", "left"]) {
			await click(`Block C, facing ${facing}`)
		}

		expect(text()).toContain("Already solved. Every block faces front.")
		expect(findButton("Copy shot counts")).toBeUndefined()

		await click("Block C, facing front")
		await click("Reset")
		expect(findButton("Block C, facing front")).toBeDefined()
		expect(text()).toContain("Set the blocks to their in-game facings.")
	})
})

describe("KowakujoPuzzleSolver", () => {
	test("warns about an unsolvable layout and disables reset when every scroll is out", async () => {
		await render(<KowakujoPuzzleSolver />)

		expect(text()).toContain("Toggle the scrolls currently pushed in.")
		expect(findButton("Reset")?.disabled).toBe(true)

		await click("Bottom Left scroll out")
		expect(text()).toContain("This layout cannot be solved.")
		expect(findButton("Copy scroll order")).toBeUndefined()

		await click("Bottom Left scroll in")
		expect(text()).toContain("Toggle the scrolls currently pushed in.")
	})

	test("lists the presses, recognises a finished layout, and resets", async () => {
		await render(<KowakujoPuzzleSolver />)

		await click("Top Middle scroll out")
		expect(container?.querySelectorAll("ol li").length).toBeGreaterThan(0)
		expect(findButton("Copy scroll order")).toBeDefined()

		for (const position of [
			"Top Left",
			"Top Right",
			"Middle Left",
			"Middle",
			"Middle Right",
			"Bottom Left",
			"Bottom Middle",
			"Bottom Right",
		]) {
			await click(`${position} scroll out`)
		}

		expect(text()).toContain("All scrolls are already pushed in. No presses needed.")
		expect(findButton("Copy scroll order")).toBeUndefined()

		await click("Reset")
		expect(findButton("Middle scroll out")).toBeDefined()
		expect(findButton("Reset")?.disabled).toBe(true)
	})
})

describe("ReckoningCode", () => {
	test("finds a two-letter element in either order and caps the selection at two", async () => {
		await render(<ReckoningCode />)

		await click("Select e")
		expect(text()).toContain("Selected E. Pick the second letter if your element has two.")
		await click("Select h")
		expect(text()).toContain("He · helium")
		expect(text()).toContain("002")
		expect(findButton("Select n")?.disabled).toBe(true)

		await click("Select e")
		expect(text()).toContain("H · hydrogen")
		expect(text()).toContain("001")

		await click("Reset")
		expect(text()).toContain("Pick the letter(s) of the periodic element.")
	})

	test("only offers letters that share an element with the first", async () => {
		await render(<ReckoningCode />)

		await click("Select w")
		expect(findButton("Select w")?.getAttribute("aria-pressed")).toBe("true")
		expect(findButton("Select a")?.disabled).toBe(true)
		expect(text()).toContain("074")
	})
})

describe("ShadowedThroneStatueSolver", () => {
	test("solves the three-statue wall and resets the statues but not the wall", async () => {
		await render(<ShadowedThroneStatueSolver />)

		expect(text()).toContain("Set the statues to their in-game facings.")
		expect(findButton("Reset")).toBeUndefined()
		expect(findButton("Statue D, facing front")).toBeUndefined()

		await click("Statue A, facing front")
		expect(text()).toMatch(/Turn statue [ABC]\d×/)
		expect(findButton("Copy turn order")).toBeDefined()

		await click("Wall 3")
		expect(findButton("Statue D, facing front")).toBeDefined()
		expect(text()).toContain("Check statue A. That facing cannot reach the center on this wall.")

		await click("Reset")
		expect(findButton("Statue A, facing front")).toBeDefined()
		expect(findButton("Statue D, facing front")).toBeDefined()
		expect(text()).toContain("Set the statues to their in-game facings.")
	})

	test("choosing a wall counts as input", async () => {
		await render(<ShadowedThroneStatueSolver />)
		await click("Wall 2")

		expect(text()).toContain("Already solved. Every statue faces the center.")
		expect(findButton("Reset")).toBeDefined()
		expect(findButton("Copy turn order")).toBeUndefined()
	})
})

describe("ShatteredVeilCode", () => {
	test("prompts for the missing choice, reveals the code, and allows unpicking", async () => {
		await render(<ShatteredVeilCode />)

		expect(text()).toContain("Select one option from each group.")
		expect(findButton("Reset")).toBeUndefined()

		await click("CRAB")
		expect(text()).toContain("Now select your chalkboard letter group.")
		await click("BCDEF")
		expect(text()).toContain("5775")
		await click("YETI")
		expect(text()).toContain("3576")
		await click("YETI")
		expect(text()).toContain("Now select your code word.")
		expect(findButton("Copy code")).toBeUndefined()

		await click("Reset")
		expect(text()).toContain("Select one option from each group.")
	})
})

describe("TerminusCode", () => {
	test("waits for every value, shows the three answers, and resets", async () => {
		await render(<TerminusCode />)

		expect(text()).toContain("Enter your X, Y, and Z values above.")
		await type("x", "10")
		await type("y", "3")
		expect(text()).toContain("Enter your X, Y, and Z values above.")
		expect(findButton("Copy code")).toBeUndefined()

		await type("z", "4")
		expect(text()).toContain("2X + 1131")
		expect(text()).toContain("2Z + Y - 56")
		expect(text()).toContain("|Y + Z - X|3")
		expect(findButton("Copy code")).toBeDefined()

		await click("Reset")
		expect(inputByName("x")?.value).toBe("")
		expect(text()).toContain("Enter your X, Y, and Z values above.")
	})

	test("rejects values above two digits", async () => {
		await render(<TerminusCode />)
		await type("x", "100")
		await type("y", "3")
		await type("z", "4")

		expect(text()).toContain("Enter positive 1 or 2 digit whole numbers (0–99).")
	})
})

describe("GKValve", () => {
	test("shows the pressures for the chosen route and resets", async () => {
		await render(<GKValve />)

		expect(text()).toContain("Pick both valve locations to calculate the pressure settings.")
		await choose("gk-green-valve", "Armory")
		expect(findButton("Reset")).toBeDefined()
		expect(text()).toContain("Pick both valve locations to calculate the pressure settings.")

		await openSelect("gk-pink-valve")
		expect(optionLabels()).toEqual([
			"Infirmary",
			"Department Store",
			"Supply Depot",
			"Dragon Command",
			"Tank Factory",
		])
		await pickOption("Infirmary")

		const rows = Arr.map(
			[...(container?.querySelectorAll("ul li") ?? [])],
			item => item.textContent,
		)

		expect(rows).toEqual([
			"Armory2",
			"InfirmaryCylinder",
			"Department Store2",
			"Supply Depot1",
			"Dragon Command2",
			"Tank Factory2",
		])
		expect(findButton("Copy valve settings")).toBeDefined()

		await click("Reset")
		expect(text()).toContain("Select Green Light Location")
		expect(text()).toContain("Pick both valve locations to calculate the pressure settings.")
	})
})

describe("SolverNumberInput", () => {
	test("starts at the minimum, steps within bounds, and disables at each end", async () => {
		await render(<NumberInputHarness initial="" min={0} max={2} />)

		expect(findButton("Decrease Number")?.disabled).toBe(true)
		await click("Increase Number")
		expect(inputByName("number")?.value).toBe("0")
		await click("Increase Number")
		await click("Increase Number")
		expect(inputByName("number")?.value).toBe("2")
		expect(findButton("Increase Number")?.disabled).toBe(true)
		await click("Decrease Number")
		expect(inputByName("number")?.value).toBe("1")
	})

	test("clamps an out-of-range value to the maximum and has no ceiling without one", async () => {
		await render(<NumberInputHarness initial="50" min={0} max={2} />)
		await click("Decrease Number")
		expect(inputByName("number")?.value).toBe("2")

		await render(<NumberInputHarness initial="50" min={1} />)
		await click("Increase Number")
		expect(inputByName("number")?.value).toBe("51")
	})
})

function NumberInputHarness({
	initial,
	min,
	max,
}: {
	initial: string
	min: number
	max?: number | undefined
}) {
	const [value, setValue] = useState(initial)

	return (
		<SolverNumberInput
			id="number"
			name="number"
			label="Number"
			value={value}
			onValueChange={setValue}
			min={min}
			max={max}
		/>
	)
}

async function render(ui: ReactNode) {
	await act(async () => root?.unmount())
	container?.remove()
	container = document.createElement("div")
	document.body.appendChild(container)
	root = createRoot(container)
	await act(async () => root?.render(ui))
}

function text() {
	return container?.textContent ?? ""
}

function findButton(name: string) {
	return Option.getOrUndefined(
		Arr.findFirst(
			[...(container?.querySelectorAll("button") ?? [])],
			button => (button.getAttribute("aria-label") ?? button.textContent) === name,
		),
	)
}

async function click(name: string) {
	const button = findButton(name)
	expect(button, `button ${name}`).toBeDefined()
	await act(async () => button?.click())
}

function inputByName(name: string) {
	return container?.querySelector<HTMLInputElement>(`input[name="${name}"]`)
}

async function type(name: string, value: string) {
	const input = inputByName(name)
	expect(input).toBeTruthy()

	await act(async () => {
		Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value)
		input?.dispatchEvent(new Event("input", { bubbles: true }))
	})
}

async function openSelect(id: string) {
	await act(async () => {
		container?.querySelector<HTMLButtonElement>(`#${id}`)?.click()
	})
}

function options() {
	return [
		...document.querySelectorAll<HTMLElement>(
			'[data-slot="select-content"][data-open] [data-slot="select-item"]',
		),
	]
}

function optionLabels() {
	return Arr.map(options(), option => option.textContent)
}

async function pickOption(label: string) {
	const option = Option.getOrUndefined(
		Arr.findFirst(options(), entry => entry.textContent === label),
	)

	expect(option, `option ${label}`).toBeDefined()
	await act(async () => option?.click())
}

async function choose(id: string, label: string) {
	await openSelect(id)
	await pickOption(label)
}
