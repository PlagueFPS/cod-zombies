import { Array as Arr, Data, Match } from "effect"
import {
	cycleFacing,
	solveStatueWall,
	TARGET_DIRECTION,
	WALL_OFFSETS,
	type StatueDirection,
	type StatueLabel,
	type StatueTurn,
	type WallId,
} from "@/utils/shadowed-throne-statue"

const FACING_FRONT: readonly StatueDirection[] = [2, 2, 2, 2]

export interface StatueSolverModel {
	readonly wallId: WallId
	/** All four facings are kept, even on the three-statue wall. */
	readonly directions: readonly StatueDirection[]
	/** The solver stays idle until the player picks a wall or turns a statue. */
	readonly hasInput: boolean
}

export const initialStatueSolver: StatueSolverModel = {
	wallId: 1,
	directions: FACING_FRONT,
	hasInput: false,
}

export type StatueSolverMessage = Data.TaggedEnum<{
	WallSelected: { readonly wallId: WallId }
	StatueTurned: { readonly index: number }
	Reset: {}
}>

export const StatueSolverMessage = Data.taggedEnum<StatueSolverMessage>()

export const updateStatueSolver = (
	model: StatueSolverModel,
	message: StatueSolverMessage,
): StatueSolverModel =>
	StatueSolverMessage.$match(message, {
		WallSelected: ({ wallId }): StatueSolverModel => ({ ...model, wallId, hasInput: true }),
		StatueTurned: ({ index }) => ({
			...model,
			directions: Arr.map(model.directions, (direction, statueIndex) =>
				statueIndex === index ? cycleFacing(direction) : direction,
			),
			hasInput: true,
		}),
		Reset: () => ({ ...initialStatueSolver, wallId: model.wallId }),
	})

/** Facings of the statues that exist on the selected wall. */
export const visibleStatues = ({ wallId, directions }: StatueSolverModel) =>
	directions.slice(0, WALL_OFFSETS[wallId].length)

export const canResetStatues = (model: StatueSolverModel) =>
	model.hasInput || !Arr.every(visibleStatues(model), facing => facing === TARGET_DIRECTION)

export type StatueSolverStatus = Data.TaggedEnum<{
	Idle: {}
	AlreadySolved: {}
	Solved: { readonly turns: readonly StatueTurn[] }
	Invalid: { readonly statue: StatueLabel }
	Unsolved: {}
}>

export const StatueSolverStatus = Data.taggedEnum<StatueSolverStatus>()

export function statueSolverStatus(model: StatueSolverModel): StatueSolverStatus {
	if (!model.hasInput) return StatueSolverStatus.Idle()

	return Match.value(solveStatueWall(visibleStatues(model), model.wallId)).pipe(
		Match.when({ status: "invalid" }, ({ statue }) => StatueSolverStatus.Invalid({ statue })),
		Match.when({ status: "unsolved" }, () => StatueSolverStatus.Unsolved()),
		Match.when({ status: "solved" }, ({ turns }) =>
			turns.length === 0
				? StatueSolverStatus.AlreadySolved()
				: StatueSolverStatus.Solved({ turns }),
		),
		Match.exhaustive,
	)
}

export const formatStatueTurns = (turns: readonly StatueTurn[]) =>
	Arr.join(
		Arr.map(turns, turn => `${turn.statue} ${turn.times}x`),
		", ",
	)
