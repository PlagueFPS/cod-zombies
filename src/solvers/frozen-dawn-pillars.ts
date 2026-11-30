import { Array as Arr, Data, Option } from "effect"
import {
	INITIAL_PILLARS,
	PILLAR_IDS,
	PILLAR_LABELS,
	rotatePillar,
	solvePillars,
	type PillarState,
} from "@/utils/frozen-dawn-pillar"

export type PillarId = (typeof PILLAR_IDS)[number]

export interface PillarSolverModel {
	readonly directions: PillarState
	/** The solver stays idle until the player changes a block. */
	readonly hasInput: boolean
}

export const initialPillarSolver: PillarSolverModel = {
	directions: INITIAL_PILLARS,
	hasInput: false,
}

export type PillarSolverMessage = Data.TaggedEnum<{
	BlockTurned: { readonly id: PillarId }
	Reset: {}
}>

export const PillarSolverMessage = Data.taggedEnum<PillarSolverMessage>()

export const updatePillarSolver = (
	model: PillarSolverModel,
	message: PillarSolverMessage,
): PillarSolverModel =>
	PillarSolverMessage.$match(message, {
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
	AlreadySolved: {}
	Solved: { readonly shots: PillarState }
}>

export const PillarSolverStatus = Data.taggedEnum<PillarSolverStatus>()

export function pillarSolverStatus({ directions, hasInput }: PillarSolverModel) {
	if (!hasInput) return PillarSolverStatus.Idle()

	return Option.match(solvePillars(directions), {
		onNone: (): PillarSolverStatus => PillarSolverStatus.Unsolvable(),
		onSome: shots =>
			Arr.every(shots, count => count === 0)
				? PillarSolverStatus.AlreadySolved()
				: PillarSolverStatus.Solved({ shots }),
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
