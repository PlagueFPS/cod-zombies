import { Array as Arr, Data, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import {
	INITIAL_PILLARS,
	PILLAR_IDS,
	PILLAR_LABELS,
	rotatePillar,
	solvePillars,
	type PillarState,
} from "@/utils/frozen-dawn-pillar"

export type PillarId = (typeof PILLAR_IDS)[number]

const PillarFacing = Schema.Literals([0, 1, 2, 3])

export const PillarSolverModel = Schema.Struct({
	directions: Schema.Tuple([PillarFacing, PillarFacing, PillarFacing, PillarFacing]),
	/** The solver stays idle until the player changes a block. */
	hasInput: Schema.Boolean,
})

export type PillarSolverModel = typeof PillarSolverModel.Type

export const initialPillarSolver: PillarSolverModel = {
	directions: INITIAL_PILLARS,
	hasInput: false,
}

export const PillarSolverMessage = UiSchema.TaggedEnum({
	BlockTurned: { id: Schema.Literals(PILLAR_IDS) },
	Reset: {},
})

export type PillarSolverMessage = typeof PillarSolverMessage.Type

export const updatePillarSolver = (
	model: PillarSolverModel,
	message: PillarSolverMessage,
): PillarSolverModel =>
	PillarSolverMessage.match(message, {
		BlockTurned: ({ id }): PillarSolverModel => {
			const turned = (block: PillarId) =>
				block === id ? rotatePillar(model.directions[block] + 1) : model.directions[block]

			return { directions: [turned(0), turned(1), turned(2), turned(3)], hasInput: true }
		},
		Reset: () => initialPillarSolver,
	})

export type PillarSolverStatus = Data.TaggedEnum<{
	Idle: {}
	Unsolvable: {}
	Solved: {}
	Solvable: { readonly shots: PillarState }
}>

export const PillarSolverStatus = Data.taggedEnum<PillarSolverStatus>()

export function pillarSolverStatus({ directions, hasInput }: PillarSolverModel) {
	if (!hasInput) return PillarSolverStatus.Idle()

	return Option.match(solvePillars(directions), {
		onNone: (): PillarSolverStatus => PillarSolverStatus.Unsolvable(),
		onSome: shots =>
			Arr.every(shots, count => count === 0)
				? PillarSolverStatus.Solved()
				: PillarSolverStatus.Solvable({ shots }),
	})
}

/** Blocks that need shooting, in left-to-right order. */
export const pillarShotList = (shots: PillarState) =>
	Arr.flatMap(PILLAR_IDS, id =>
		shots[id] > 0 ? [{ id, label: PILLAR_LABELS[id], count: shots[id] }] : [],
	)

export const formatPillarShots = (shots: PillarState) =>
	Arr.join(
		Arr.map(pillarShotList(shots), shot => `${shot.label} ${shot.count}x`),
		", ",
	)
