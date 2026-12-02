import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Option, Schema, String as Str } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { periodicTable } from "@/data/reckoning-elements"
import {
	availableLetters,
	ELEMENT_LETTERS,
	elementCode,
	ElementSolverMessage,
	initialElementSolver,
	isLetterDisabled,
	matchElement,
	updateElementSolver,
} from "@/solvers/reckoning-element"

const toggle = (letter: string) => ElementSolverMessage.LetterToggled({ letter })

const play = (letters: readonly string[]) =>
	Arr.reduce(letters, initialElementSolver, (model, letter) =>
		updateElementSolver(model, toggle(letter)),
	)

const lettersArb = Arbitrary.array(Arbitrary.schema(Schema.Literals([...ELEMENT_LETTERS])), {
	maxLength: 12,
})

describe("updateElementSolver", () => {
	it.prop("holds at most two distinct letters that share an element", [lettersArb], ([letters]) => {
		const [first, second, ...rest] = play(letters)

		expect(rest).toEqual([])

		if (first === undefined || second === undefined) return

		expect(second).not.toBe(first)
		expect(Option.isSome(matchElement([first, second]))).toBe(true)
	})

	it.prop("changes nothing when a disabled letter is toggled", [lettersArb], ([letters]) => {
		const model = play(letters)
		const disabled = Arr.filter(ELEMENT_LETTERS, letter => isLetterDisabled(model, letter))

		for (const letter of disabled) {
			expect(updateElementSolver(model, toggle(letter))).toBe(model)
		}
	})

	test("removes a picked letter and keeps the other", () => {
		expect(play(["h", "e", "h"])).toEqual(["e"])
		expect(updateElementSolver(["h", "e"], ElementSolverMessage.Reset())).toEqual([])
	})
})

describe("availableLetters", () => {
	test("offers every letter first and none after two", () => {
		expect([...availableLetters([])]).toEqual([...ELEMENT_LETTERS])
		expect(availableLetters(["h", "e"]).size).toBe(0)
	})

	test("offers only letters that complete an element", () => {
		expect([...availableLetters(["w"])]).toEqual([])
		expect(availableLetters(["x"])).toEqual(new Set(["e"]))
	})
})

describe("matchElement", () => {
	test("finds every element by its letters in order", () => {
		for (const element of periodicTable) {
			const letters = Str.split(Str.toLowerCase(element.initials), "")
			expect(matchElement(letters)).toEqual(Option.some(element))
		}
	})

	test("corrects a reversed pair but prefers the picked order", () => {
		const idOf = (letters: readonly string[]) =>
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
