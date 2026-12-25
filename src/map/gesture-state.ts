import { Array as Arr, Data, Match, Option } from "effect"
import {
	FLING_SAMPLE_MS,
	flingVelocity,
	isWithinDoubleTap,
	MIN_GLIDE_PX_PER_MS,
	MOUSE_DRAG_THRESHOLD_PX,
	TOUCH_DRAG_THRESHOLD_PX,
	type PointerSample,
} from "@/map/motion"

interface Point {
	readonly x: number
	readonly y: number
}

interface Pointer extends Point {
	readonly id: number
}

export interface GestureState {
	/** The fingers, or the mouse, that are down. */
	readonly pointers: ReadonlyArray<Pointer>
	readonly touched: boolean
	/** How far the pointer has gone since the press, in pixels. Endless once a second one joins. */
	readonly travelled: number
	readonly dragThreshold: number
	readonly samples: ReadonlyArray<PointerSample>
	/** Whether the next click ends a drag, so it must not reach the marker under the pointer. */
	readonly blocksClick: boolean
	readonly lastTap: PointerSample | null
}

interface PointerAt extends Pointer {
	/** When it happened, in milliseconds. */
	readonly t: number
}

export type GestureEvent = Data.TaggedEnum<{
	/** `type` is the event's `pointerType`. */
	Pressed: PointerAt & { readonly type: string }
	Moved: PointerAt
	Lifted: PointerAt & { readonly onButton: boolean }
	Canceled: { readonly id: number }
	Clicked: {}
}>

export const GestureEvent = Data.taggedEnum<GestureEvent>()

export type GestureCommand = Data.TaggedEnum<{
	None: {}
	Stop: {}
	Drag: { readonly id: number; readonly dx: number; readonly dy: number }
	/** Zooms by `levels` as the point between the fingers goes from one place to another. */
	Pinch: { readonly levels: number; readonly from: Point; readonly to: Point }
	DoubleTap: Point
	Fling: { readonly vx: number; readonly vy: number }
	Settle: {}
	BlockClick: {}
}>

export const GestureCommand = Data.taggedEnum<GestureCommand>()

export const noGesture: GestureState = {
	pointers: [],
	touched: false,
	travelled: 0,
	dragThreshold: MOUSE_DRAG_THRESHOLD_PX,
	samples: [],
	blocksClick: false,
	lastTap: null,
}

type Step = readonly [state: GestureState, command: GestureCommand]

const { None, Stop, Drag, Pinch, DoubleTap, Fling, Settle, BlockClick } = GestureCommand

const without = (pointers: ReadonlyArray<Pointer>, id: number) =>
	Arr.filter(pointers, pointer => pointer.id !== id)

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

const isDrag = ({ travelled, dragThreshold }: GestureState) => travelled > dragThreshold

const press = (
	state: GestureState,
	{ id, x, y, t, type }: Data.TaggedEnum.Value<GestureEvent, "Pressed">,
): Step => {
	const pointers = [...without(state.pointers, id), { id, x, y }]
	const pressed = { ...state, pointers, touched: type === "touch", blocksClick: false }

	return [
		pointers.length > 1
			? pressed
			: {
					...pressed,
					travelled: 0,
					dragThreshold: type === "mouse" ? MOUSE_DRAG_THRESHOLD_PX : TOUCH_DRAG_THRESHOLD_PX,
					samples: [{ x, y, t }],
				},
		Stop(),
	]
}

const move = (
	state: GestureState,
	previous: Pointer,
	{ id, x, y, t }: Data.TaggedEnum.Value<GestureEvent, "Moved">,
): Step => {
	const others = without(state.pointers, id)
	const moved = { ...state, pointers: [...others, { id, x, y }] }
	const [other] = others

	if (other === undefined) {
		const dragged = {
			...moved,
			travelled: state.travelled + distance({ x, y }, previous),
			samples: [
				...Arr.filter(state.samples, sample => t - sample.t <= FLING_SAMPLE_MS),
				{ x, y, t },
			],
		}

		return [
			dragged,
			isDrag(dragged) ? Drag({ id, dx: x - previous.x, dy: y - previous.y }) : None(),
		]
	}

	if (others.length > 1) return [moved, None()]
	const before = distance(previous, other)

	return [
		{ ...moved, travelled: Number.POSITIVE_INFINITY },
		Pinch({
			levels: before > 0 ? Math.log2(distance({ x, y }, other) / before) : 0,
			from: middle(previous, other),
			to: middle({ x, y }, other),
		}),
	]
}

const release = (
	state: GestureState,
	id: number,
	letGo: (released: GestureState) => Step,
): Step => {
	const pointers = without(state.pointers, id)

	return pointers.length > 0
		? [{ ...state, pointers, samples: [] }, None()]
		: letGo({ ...state, pointers, blocksClick: isDrag(state) })
}

const lift = (
	state: GestureState,
	{ x, y, t, onButton }: Data.TaggedEnum.Value<GestureEvent, "Lifted">,
): Step => {
	const tap = state.touched && !isDrag(state) && !onButton ? { x, y, t } : null

	if (tap !== null && state.lastTap !== null && isWithinDoubleTap(state.lastTap, tap))
		return [{ ...state, lastTap: null }, DoubleTap({ x, y })]
	const fling = isDrag(state) ? flingVelocity(state.samples, t) : null

	return [
		{ ...state, lastTap: state.touched ? tap : state.lastTap },
		fling !== null && Math.hypot(fling.vx, fling.vy) > MIN_GLIDE_PX_PER_MS
			? Fling(fling)
			: Settle(),
	]
}

/** What a press, a move, a release or a click on the map does to it. */
export const stepGesture = (state: GestureState, event: GestureEvent): Step => {
	const whileDown = (id: number, then: (pointer: Pointer) => Step): Step =>
		Option.match(
			Arr.findFirst(state.pointers, pointer => pointer.id === id),
			{ onNone: () => [state, None()], onSome: then },
		)

	return Match.value(event).pipe(
		Match.withReturnType<Step>(),
		Match.tagsExhaustive({
			Pressed: pressed => press(state, pressed),
			Moved: moved => whileDown(moved.id, previous => move(state, previous, moved)),
			Lifted: lifted =>
				whileDown(lifted.id, () => release(state, lifted.id, released => lift(released, lifted))),
			Canceled: ({ id }) =>
				whileDown(id, () => release(state, id, released => [released, Settle()])),
			Clicked: () =>
				state.blocksClick ? [{ ...state, blocksClick: false }, BlockClick()] : [state, None()],
		}),
	)
}
