import { Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { chalkboardCodes, codeWords } from "@/data/shattered-veil-codes"
import {
	ChalkboardMessage,
	chalkboardStatus,
	ChalkboardStatus,
	initialChalkboard,
	LETTER_GROUPS,
	updateChalkboard,
} from "@/solvers/shattered-veil-code"

describe("updateChalkboard", () => {
	test("replaces and clears each choice separately", () => {
		const crab = updateChalkboard(
			initialChalkboard,
			ChalkboardMessage.CodeWordToggled({ codeWord: "CRAB", pressed: true }),
		)

		const yeti = updateChalkboard(
			crab,
			ChalkboardMessage.CodeWordToggled({ codeWord: "YETI", pressed: true }),
		)

		const grouped = updateChalkboard(
			yeti,
			ChalkboardMessage.LetterGroupToggled({ letterGroup: "E", pressed: true }),
		)

		expect(grouped).toEqual({ codeWord: Option.some("YETI"), letterGroup: Option.some("E") })
		expect(
			updateChalkboard(
				grouped,
				ChalkboardMessage.CodeWordToggled({ codeWord: "YETI", pressed: false }),
			),
		).toEqual({ codeWord: Option.none(), letterGroup: Option.some("E") })
		expect(updateChalkboard(grouped, ChalkboardMessage.Reset())).toBe(initialChalkboard)
	})
})

describe("chalkboardStatus", () => {
	test("names the missing choice", () => {
		expect(chalkboardStatus(initialChalkboard)).toEqual(ChalkboardStatus.Empty())
		expect(chalkboardStatus({ ...initialChalkboard, codeWord: Option.some("MOTH") })).toEqual(
			ChalkboardStatus.NeedsLetterGroup(),
		)
		expect(chalkboardStatus({ ...initialChalkboard, letterGroup: Option.some("E") })).toEqual(
			ChalkboardStatus.NeedsCodeWord(),
		)
	})

	test("reveals the code for every pair", () => {
		for (const word of codeWords) {
			for (const group of LETTER_GROUPS) {
				expect(
					chalkboardStatus({ codeWord: Option.some(word), letterGroup: Option.some(group) }),
				).toEqual(ChalkboardStatus.Solved({ code: String(chalkboardCodes[group][word]) }))
			}
		}
	})
})
