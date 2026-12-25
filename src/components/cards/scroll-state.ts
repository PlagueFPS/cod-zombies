import { Data, Match } from "effect"

export interface ScrollState {
	readonly hovered: boolean
	readonly focused: boolean
	readonly phase: "Still" | "Waiting" | "Scrolling"
}

export type ScrollEvent = Data.TaggedEnum<{
	Hovered: { readonly on: boolean }
	Focused: { readonly on: boolean }
	WaitEnded: {}
	Resized: {}
	CannotScroll: {}
}>

export const ScrollEvent = Data.taggedEnum<ScrollEvent>()

export type ScrollCommand = "None" | "RestartWait" | "Rest" | "RestartScroll" | "ReturnToTop"

export const atRest: ScrollState = { hovered: false, focused: false, phase: "Still" }

type Step = readonly [state: ScrollState, command: ScrollCommand]

const attend = (state: ScrollState): Step => {
	if (!state.hovered && !state.focused)
		return [{ ...state, phase: "Still" }, state.phase === "Scrolling" ? "ReturnToTop" : "Rest"]

	return state.phase === "Still" ? [{ ...state, phase: "Waiting" }, "RestartWait"] : [state, "None"]
}

export const step = (state: ScrollState, event: ScrollEvent): Step =>
	Match.value(event).pipe(
		Match.withReturnType<Step>(),
		Match.tagsExhaustive({
			Hovered: ({ on }) => attend({ ...state, hovered: on }),
			Focused: ({ on }) => attend({ ...state, focused: on }),
			WaitEnded: () =>
				state.phase === "Waiting"
					? [{ ...state, phase: "Scrolling" }, "RestartScroll"]
					: [state, "None"],
			Resized: () => [{ ...state, phase: "Scrolling" }, "RestartScroll"],
			CannotScroll: () => [{ ...state, phase: "Still" }, "None"],
		}),
	)
