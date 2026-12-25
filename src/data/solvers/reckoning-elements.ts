import { Array as Arr, Option, Predicate, String as Str } from "effect"

export interface Element {
	/** element name lowercased */
	id: string
	/** chemical symbol */
	initials: string
	/** atomic number */
	number: number
}

export const periodicTable: Element[] = [
	{ id: "hydrogen", initials: "H", number: 1 },
	{ id: "helium", initials: "He", number: 2 },
	{ id: "lithium", initials: "Li", number: 3 },
	{ id: "beryllium", initials: "Be", number: 4 },
	{ id: "boron", initials: "B", number: 5 },
	{ id: "carbon", initials: "C", number: 6 },
	{ id: "nitrogen", initials: "N", number: 7 },
	{ id: "oxygen", initials: "O", number: 8 },
	{ id: "fluorine", initials: "F", number: 9 },
	{ id: "neon", initials: "Ne", number: 10 },
	{ id: "sodium", initials: "Na", number: 11 },
	{ id: "magnesium", initials: "Mg", number: 12 },
	{ id: "aluminium", initials: "Al", number: 13 },
	{ id: "silicon", initials: "Si", number: 14 },
	{ id: "phosphorus", initials: "P", number: 15 },
	{ id: "sulfur", initials: "S", number: 16 },
	{ id: "chlorine", initials: "Cl", number: 17 },
	{ id: "argon", initials: "Ar", number: 18 },
	{ id: "potassium", initials: "K", number: 19 },
	{ id: "calcium", initials: "Ca", number: 20 },
	{ id: "scandium", initials: "Sc", number: 21 },
	{ id: "titanium", initials: "Ti", number: 22 },
	{ id: "vanadium", initials: "V", number: 23 },
	{ id: "chromium", initials: "Cr", number: 24 },
	{ id: "manganese", initials: "Mn", number: 25 },
	{ id: "iron", initials: "Fe", number: 26 },
	{ id: "cobalt", initials: "Co", number: 27 },
	{ id: "nickel", initials: "Ni", number: 28 },
	{ id: "copper", initials: "Cu", number: 29 },
	{ id: "zinc", initials: "Zn", number: 30 },
	{ id: "gallium", initials: "Ga", number: 31 },
	{ id: "germanium", initials: "Ge", number: 32 },
	{ id: "arsenic", initials: "As", number: 33 },
	{ id: "selenium", initials: "Se", number: 34 },
	{ id: "bromine", initials: "Br", number: 35 },
	{ id: "krypton", initials: "Kr", number: 36 },
	{ id: "rubidium", initials: "Rb", number: 37 },
	{ id: "strontium", initials: "Sr", number: 38 },
	{ id: "yttrium", initials: "Y", number: 39 },
	{ id: "zirconium", initials: "Zr", number: 40 },
	{ id: "niobium", initials: "Nb", number: 41 },
	{ id: "molybdenum", initials: "Mo", number: 42 },
	{ id: "technetium", initials: "Tc", number: 43 },
	{ id: "ruthenium", initials: "Ru", number: 44 },
	{ id: "rhodium", initials: "Rh", number: 45 },
	{ id: "palladium", initials: "Pd", number: 46 },
	{ id: "silver", initials: "Ag", number: 47 },
	{ id: "cadmium", initials: "Cd", number: 48 },
	{ id: "indium", initials: "In", number: 49 },
	{ id: "tin", initials: "Sn", number: 50 },
	{ id: "antimony", initials: "Sb", number: 51 },
	{ id: "tellurium", initials: "Te", number: 52 },
	{ id: "iodine", initials: "I", number: 53 },
	{ id: "xenon", initials: "Xe", number: 54 },
	{ id: "caesium", initials: "Cs", number: 55 },
	{ id: "barium", initials: "Ba", number: 56 },
	{ id: "lanthanum", initials: "La", number: 57 },
	{ id: "cerium", initials: "Ce", number: 58 },
	{ id: "praseodymium", initials: "Pr", number: 59 },
	{ id: "neodymium", initials: "Nd", number: 60 },
	{ id: "promethium", initials: "Pm", number: 61 },
	{ id: "samarium", initials: "Sm", number: 62 },
	{ id: "europium", initials: "Eu", number: 63 },
	{ id: "gadolinium", initials: "Gd", number: 64 },
	{ id: "terbium", initials: "Tb", number: 65 },
	{ id: "dysprosium", initials: "Dy", number: 66 },
	{ id: "holmium", initials: "Ho", number: 67 },
	{ id: "erbium", initials: "Er", number: 68 },
	{ id: "thulium", initials: "Tm", number: 69 },
	{ id: "ytterbium", initials: "Yb", number: 70 },
	{ id: "lutetium", initials: "Lu", number: 71 },
	{ id: "hafnium", initials: "Hf", number: 72 },
	{ id: "tantalum", initials: "Ta", number: 73 },
	{ id: "tungsten", initials: "W", number: 74 },
	{ id: "rhenium", initials: "Re", number: 75 },
	{ id: "osmium", initials: "Os", number: 76 },
	{ id: "iridium", initials: "Ir", number: 77 },
	{ id: "platinum", initials: "Pt", number: 78 },
	{ id: "gold", initials: "Au", number: 79 },
	{ id: "mercury", initials: "Hg", number: 80 },
	{ id: "thallium", initials: "Tl", number: 81 },
	{ id: "lead", initials: "Pb", number: 82 },
	{ id: "bismuth", initials: "Bi", number: 83 },
	{ id: "polonium", initials: "Po", number: 84 },
	{ id: "astatine", initials: "At", number: 85 },
	{ id: "radon", initials: "Rn", number: 86 },
	{ id: "francium", initials: "Fr", number: 87 },
	{ id: "radium", initials: "Ra", number: 88 },
	{ id: "actinium", initials: "Ac", number: 89 },
	{ id: "thorium", initials: "Th", number: 90 },
	{ id: "protactinium", initials: "Pa", number: 91 },
	{ id: "uranium", initials: "U", number: 92 },
	{ id: "neptunium", initials: "Np", number: 93 },
	{ id: "plutonium", initials: "Pu", number: 94 },
	{ id: "americium", initials: "Am", number: 95 },
	{ id: "curium", initials: "Cm", number: 96 },
	{ id: "berkelium", initials: "Bk", number: 97 },
	{ id: "californium", initials: "Cf", number: 98 },
	{ id: "einsteinium", initials: "Es", number: 99 },
	{ id: "fermium", initials: "Fm", number: 100 },
	{ id: "mendelevium", initials: "Md", number: 101 },
	{ id: "nobelium", initials: "No", number: 102 },
	{ id: "lawrencium", initials: "Lr", number: 103 },
	{ id: "rutherfordium", initials: "Rf", number: 104 },
	{ id: "dubnium", initials: "Db", number: 105 },
	{ id: "seaborgium", initials: "Sg", number: 106 },
	{ id: "bohrium", initials: "Bh", number: 107 },
	{ id: "hassium", initials: "Hs", number: 108 },
	{ id: "meitnerium", initials: "Mt", number: 109 },
	{ id: "darmstadtium", initials: "Ds", number: 110 },
	{ id: "roentgenium", initials: "Rg", number: 111 },
	{ id: "copernicium", initials: "Cn", number: 112 },
	{ id: "nihonium", initials: "Nh", number: 113 },
	{ id: "flerovium", initials: "Fl", number: 114 },
	{ id: "moscovium", initials: "Mc", number: 115 },
	{ id: "livermorium", initials: "Lv", number: 116 },
	{ id: "tennessine", initials: "Ts", number: 117 },
	{ id: "oganesson", initials: "Og", number: 118 },
]

const MAX_LETTERS = 2

/** Every letter used by an element symbol, sorted. */
export const ELEMENT_LETTERS: ReadonlyArray<string> = [
	...new Set(
		Arr.flatMap(periodicTable, element => Str.split(Str.toLowerCase(element.initials), "")),
	),
].sort()

/** The letters that can follow `letters` and still spell a symbol, in either order. */
export function availableLetters(letters: ReadonlyArray<string>): ReadonlySet<string> {
	const [first] = letters

	if (Predicate.isUndefined(first)) return new Set(ELEMENT_LETTERS)

	if (letters.length >= MAX_LETTERS) return new Set<string>()

	const available = new Set<string>()

	for (const element of periodicTable) {
		const initials = Str.toLowerCase(element.initials)

		if (!Str.includes(first)(initials)) continue

		const other = initials[0] === first ? initials[1] : initials[0]

		if (Predicate.isNotUndefined(other)) available.add(other)
	}

	return available
}

const findElement = (initials: string) =>
	Arr.findFirst(periodicTable, element => Str.toLowerCase(element.initials) === initials)

/** The given order wins when both orders are symbols, as with `In` and `Ni`. */
export function matchElement(letters: ReadonlyArray<string>): Option.Option<Element> {
	const [first, second] = letters

	if (Predicate.isUndefined(first) || letters.length > MAX_LETTERS) return Option.none()

	if (Predicate.isUndefined(second)) return findElement(first)

	return findElement(`${first}${second}`).pipe(
		Option.orElse(() => findElement(`${second}${first}`)),
	)
}

/** Keypad code for an element: its atomic number as three digits. */
export const elementCode = (element: Element) => Str.padStart(3, "0")(String(element.number))
