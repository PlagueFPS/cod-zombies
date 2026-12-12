import { Array as Arr, Option, Predicate, Schema, String as Str } from "effect"
import { UiSchema } from "effect/ui"
import { periodicTable, type Element } from "@/data/reckoning-elements"

const MAX_LETTERS = 2

/** Every letter used by an element symbol, sorted. */
export const ELEMENT_LETTERS: readonly string[] = [
	...new Set(
		Arr.flatMap(periodicTable, element => Str.split(Str.toLowerCase(element.initials), "")),
	),
].sort()

/** Selected lowercase letters in the order they were picked. */
export const ElementSolverModel = Schema.Array(Schema.String)

export type ElementSolverModel = typeof ElementSolverModel.Type

export const initialElementSolver: ElementSolverModel = []

export const ElementSolverMessage = UiSchema.TaggedEnum({
	LetterToggled: { letter: Schema.String },
	Reset: {},
})

export type ElementSolverMessage = typeof ElementSolverMessage.Type

/** Letters that can be added to the selection without leaving the periodic table. */
export function availableLetters(selected: ElementSolverModel): ReadonlySet<string> {
	const [first] = selected

	if (Predicate.isUndefined(first)) return new Set(ELEMENT_LETTERS)

	if (selected.length >= MAX_LETTERS) return new Set<string>()

	const letters = new Set<string>()

	for (const element of periodicTable) {
		const initials = Str.toLowerCase(element.initials)

		if (!Str.includes(first)(initials)) continue

		const other = initials[0] === first ? initials[1] : initials[0]

		if (Predicate.isNotUndefined(other)) letters.add(other)
	}

	return letters
}

export const isLetterDisabled = (selected: ElementSolverModel, letter: string) =>
	!selected.includes(letter) && !availableLetters(selected).has(letter)

export const updateElementSolver = (
	selected: ElementSolverModel,
	message: ElementSolverMessage,
): ElementSolverModel =>
	ElementSolverMessage.match(message, {
		LetterToggled: ({ letter }): ElementSolverModel => {
			if (selected.includes(letter)) return Arr.filter(selected, current => current !== letter)

			return isLetterDisabled(selected, letter) ? selected : [...selected, letter]
		},
		Reset: () => initialElementSolver,
	})

const findElement = (initials: string) =>
	Arr.findFirst(periodicTable, element => Str.toLowerCase(element.initials) === initials)

/** The picked order wins when both orders are symbols, as with `In` and `Ni`. */
export function matchElement(selected: ElementSolverModel): Option.Option<Element> {
	const [first, second] = selected

	if (Predicate.isUndefined(first) || selected.length > MAX_LETTERS) return Option.none()

	if (Predicate.isUndefined(second)) return findElement(first)

	return findElement(`${first}${second}`).pipe(
		Option.orElse(() => findElement(`${second}${first}`)),
	)
}

/** Keypad code for an element: its atomic number as three digits. */
export const elementCode = (element: Element) => Str.padStart(3, "0")(String(element.number))
