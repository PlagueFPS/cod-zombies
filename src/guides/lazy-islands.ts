import type { GuideIslands } from "@/guides/vocabulary"
import type { Markdown } from "effect/ui/html"
import { Array as Arr, Option, Predicate, Record as Rec } from "effect"
import { Component } from "effect/ui"

export const Carousel = Component.lazy("Carousel", () => import("./carousel").then(m => m.Carousel))

// Each guide has one or two solvers at most, so each loads on its own.

export const AotrtChemicalTool = Component.lazy("AotrtChemicalTool", () =>
	import("../components/solvers/aotrt-chemical-tool").then(m => m.AotrtChemicalTool),
)

export const AotrtNumberTool = Component.lazy("AotrtNumberTool", () =>
	import("../components/solvers/aotrt-number-tool").then(m => m.AotrtNumberTool),
)

export const DravakarPuzzle = Component.lazy("DravakarPuzzle", () =>
	import("../components/solvers/dravakar-puzzle").then(m => m.DravakarPuzzle),
)

export const FrozenDawnPillarSolver = Component.lazy("FrozenDawnPillarSolver", () =>
	import("../components/solvers/frozen-dawn-pillar-solver").then(m => m.FrozenDawnPillarSolver),
)

export const GkValve = Component.lazy("GkValve", () =>
	import("../components/solvers/gk-valve").then(m => m.GkValve),
)

export const KowakujoPuzzleSolver = Component.lazy("KowakujoPuzzleSolver", () =>
	import("../components/solvers/kowakujo-puzzle-solver").then(m => m.KowakujoPuzzleSolver),
)

export const ReckoningCode = Component.lazy("ReckoningCode", () =>
	import("../components/solvers/reckoning-code").then(m => m.ReckoningCode),
)

export const ShadowedThroneStatueSolver = Component.lazy("ShadowedThroneStatueSolver", () =>
	import("../components/solvers/shadowed-throne-statue-solver").then(
		m => m.ShadowedThroneStatueSolver,
	),
)

export const ShatteredVeilCode = Component.lazy("ShatteredVeilCode", () =>
	import("../components/solvers/shattered-veil-chalkboard-code").then(m => m.ShatteredVeilCode),
)

export const TbfbDiskPuzzle = Component.lazy("TbfbDiskPuzzle", () =>
	import("../components/solvers/tbfb-disk-puzzle").then(m => m.TbfbDiskPuzzle),
)

export const TerminusCode = Component.lazy("TerminusCode", () =>
	import("../components/solvers/terminus-code").then(m => m.TerminusCode),
)

const byName = {
	Carousel,
	ChalkboardCode: ShatteredVeilCode,
	ChemicalTool: AotrtChemicalTool,
	DiskPuzzle: TbfbDiskPuzzle,
	DravakarPuzzle,
	KowakujoSolver: KowakujoPuzzleSolver,
	NumberTool: AotrtNumberTool,
	PillarSolver: FrozenDawnPillarSolver,
	ReckoningCode,
	StatueSolver: ShadowedThroneStatueSolver,
	TerminusCode,
	ValveSolver: GkValve,
} satisfies Record<
	Exclude<keyof typeof GuideIslands, "Image" | "YouTube">,
	{ readonly preload: () => Promise<void> }
>

const namesIn = ({ blocks }: Markdown.DocumentEncoded) =>
	Arr.dedupe(
		Arr.flatMap(blocks, block => (Predicate.isTagged(block, "Island") ? [block.name] : [])),
	)

/** Loads the code of the islands a guide has. One that fails says so in its place in the guide. */
export const preloadIslands = (document: Markdown.DocumentEncoded) =>
	Promise.allSettled(
		Arr.map(namesIn(document), name =>
			Option.match(Rec.get<string, { readonly preload: () => Promise<void> }>(byName, name), {
				onNone: () => Promise.resolve(),
				onSome: ({ preload }) => preload(),
			}),
		),
	)

/** Where the code of each island is, by its path from the project root. */
const moduleByName: Readonly<Record<keyof typeof byName, string>> = {
	Carousel: "src/guides/carousel.ts",
	ChalkboardCode: "src/components/solvers/shattered-veil-chalkboard-code.ts",
	ChemicalTool: "src/components/solvers/aotrt-chemical-tool.ts",
	DiskPuzzle: "src/components/solvers/tbfb-disk-puzzle.ts",
	DravakarPuzzle: "src/components/solvers/dravakar-puzzle.ts",
	KowakujoSolver: "src/components/solvers/kowakujo-puzzle-solver.ts",
	NumberTool: "src/components/solvers/aotrt-number-tool.ts",
	PillarSolver: "src/components/solvers/frozen-dawn-pillar-solver.ts",
	ReckoningCode: "src/components/solvers/reckoning-code.ts",
	StatueSolver: "src/components/solvers/shadowed-throne-statue-solver.ts",
	TerminusCode: "src/components/solvers/terminus-code.ts",
	ValveSolver: "src/components/solvers/gk-valve.ts",
}

/** The modules `preloadIslands` loads for a guide. */
export const islandModules = (document: Markdown.DocumentEncoded) =>
	Arr.flatMap(namesIn(document), name =>
		Option.toArray(Rec.get<string, string>(moduleByName, name)),
	)
