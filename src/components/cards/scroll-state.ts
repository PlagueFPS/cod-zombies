import { Data, Match } from "effect"

export interface ScrollState {
	readonly hovered: boolean
	readonly focused: boolean
	readonly phase: "Still" | "Delaying" | "Lifting" | "Scrolling"
	readonly latestLift: number
}

export type ScrollEvent = Data.TaggedEnum<{
	Hovered: { readonly on: boolean }
	Focused: { readonly on: boolean }
	DelayEnded: {}
	LiftEnded: { readonly lift: number }
	Resized: {}
	CannotScroll: {}
}>

export const ScrollEvent = Data.taggedEnum<ScrollEvent>()

export type ScrollCommand = "None" | "Delay" | "AwaitLift" | "RestartScroll" | "Stop"

export const atRest: ScrollState = { hovered: false, focused: false, phase: "Still", latestLift: 0 }

type Step = readonly [state: ScrollState, command: ScrollCommand]

const attend = (state: ScrollState): Step => {
	if (!state.hovered && !state.focused) return [{ ...state, phase: "Still" }, "Stop"]

	return state.phase === "Still" ? [{ ...state, phase: "Delaying" }, "Delay"] : [state, "None"]
}

export const step = (state: ScrollState, event: ScrollEvent): Step =>
	Match.value(event).pipe(
		Match.withReturnType<Step>(),
		Match.tagsExhaustive({
			Hovered: ({ on }) => attend({ ...state, hovered: on }),
			Focused: ({ on }) => attend({ ...state, focused: on }),
			DelayEnded: () => [
				{ ...state, phase: "Lifting", latestLift: state.latestLift + 1 },
				"AwaitLift",
			],
			LiftEnded: ({ lift }) =>
				state.phase === "Lifting" && lift === state.latestLift
					? [{ ...state, phase: "Scrolling" }, "RestartScroll"]
					: [state, "None"],
			Resized: () => [{ ...state, phase: "Scrolling" }, "RestartScroll"],
			CannotScroll: () => [{ ...state, phase: "Still" }, "None"],
		}),
	)
