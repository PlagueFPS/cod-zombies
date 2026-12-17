import { Option, String as Str } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	availableLetters,
	ELEMENT_LETTERS,
	elementCode,
	matchElement,
	periodicTable,
} from "@/data/solvers/reckoning-elements"

describe("availableLetters", () => {
	test("offers every letter first and none after two", () => {
		expect([...availableLetters([])]).toEqual([...ELEMENT_LETTERS])
		expect(availableLetters(["h", "e"]).size).toBe(0)
	})

	test("offers only letters that complete an element", () => {
		expect([...availableLetters(["w"])]).toEqual([])
		expect(availableLetters(["x"])).toEqual(new Set(["e"]))

		for (const first of ELEMENT_LETTERS) {
			for (const second of availableLetters([first])) {
				expect(Option.isSome(matchElement([first, second]))).toBe(true)
			}
		}
	})
})

describe("matchElement", () => {
	test("finds every element by its letters in order", () => {
		for (const element of periodicTable) {
			const letters = Str.split(Str.toLowerCase(element.initials), "")
			expect(matchElement(letters)).toEqual(Option.some(element))
		}
	})

	test("corrects a reversed pair but prefers the given order", () => {
		const idOf = (letters: ReadonlyArray<string>) =>
			matchElement(letters).pipe(
				Option.map(element => element.id),
				Option.getOrUndefined,
			)

		expect(idOf(["e", "h"])).toBe("helium")
		expect(idOf(["i", "n"])).toBe("indium")
		expect(idOf(["n", "i"])).toBe("nickel")
		expect(idOf([])).toBeUndefined()
		expect(idOf(["e"])).toBeUndefined()
	})
})

test("pads the atomic number to three digits", () => {
	expect(elementCode({ id: "hydrogen", initials: "H", number: 1 })).toBe("001")
	expect(elementCode({ id: "fermium", initials: "Fm", number: 100 })).toBe("100")
})
