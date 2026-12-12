import { Component } from "effect/ui"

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
