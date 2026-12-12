import { Array as Arr, Data, Match, Schema } from "effect"
import { UiSchema } from "effect/ui"
import {
	cycleFacing,
	solveStatueWall,
	STATUE_DIRECTIONS,
	TARGET_DIRECTION,
	WALL_IDS,
	WALL_OFFSETS,
	type StatueDirection,
	type StatueLabel,
	type StatueTurn,
} from "@/utils/shadowed-throne-statue"

const FACING_FRONT: readonly StatueDirection[] = [2, 2, 2, 2]

export const StatueSolverModel = Schema.Struct({
	wallId: Schema.Literals(WALL_IDS),
	/** All four facings are kept, even on the three-statue wall. */
	directions: Schema.Array(Schema.Literals(STATUE_DIRECTIONS)),
	/** The solver stays idle until the player picks a wall or turns a statue. */
	hasInput: Schema.Boolean,
})

export type StatueSolverModel = typeof StatueSolverModel.Type

export const initialStatueSolver: StatueSolverModel = {
	wallId: 1,
	directions: FACING_FRONT,
	hasInput: false,
}

export const StatueSolverMessage = UiSchema.TaggedEnum({
	WallSelected: { wallId: Schema.Literals(WALL_IDS) },
	StatueTurned: { index: Schema.Finite },
	Reset: {},
})

export type StatueSolverMessage = typeof StatueSolverMessage.Type

export const updateStatueSolver = (
	model: StatueSolverModel,
	message: StatueSolverMessage,
): StatueSolverModel =>
	StatueSolverMessage.match(message, {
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
	Solved: {}
	Solvable: { readonly turns: readonly StatueTurn[] }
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
			turns.length === 0 ? StatueSolverStatus.Solved() : StatueSolverStatus.Solvable({ turns }),
		),
		Match.exhaustive,
	)
}

export const formatStatueTurns = (turns: readonly StatueTurn[]) =>
	Arr.join(
		Arr.map(turns, turn => `${turn.statue} ${turn.times}x`),
		", ",
	)
