import { it } from "@effect/vitest"
import { Arbitrary, Array as Arr, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	GestureCommand,
	GestureEvent,
	noGesture,
	stepGesture,
	type GestureState,
} from "@/map/gesture-state"
import { MOUSE_DRAG_THRESHOLD_PX, TOUCH_DRAG_THRESHOLD_PX } from "@/map/motion"

const Coordinate = Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 0, maximum: 400 })))

const Happening = Schema.Struct({
	type: Schema.Literals(["press", "move", "move", "move", "lift", "cancel", "click"]),
	id: Schema.Literals([1, 2, 3]),
	x: Coordinate,
	y: Coordinate,
	/** Milliseconds since the last one. */
	after: Schema.Int.pipe(Schema.check(Schema.isBetween({ minimum: 1, maximum: 200 }))),
	onButton: Schema.Boolean,
})

const PointerType = Schema.Literals(["mouse", "touch", "pen"])

type PointerType = typeof PointerType.Type

type Happening = typeof Happening.Type

const happeningsArb = Arbitrary.array(Arbitrary.schema(Happening), { maxLength: 60 })

const pathArb = Arbitrary.array(Arbitrary.schema(Schema.Struct({ x: Coordinate, y: Coordinate })), {
	minLength: 1,
	maxLength: 20,
})

const options = { arbitrary: { runs: 1000 } }

const eventOf = ({ type, id, x, y, onButton }: Happening, t: number, pointerType: PointerType) => {
	const at = { id, x, y, t }

	return {
		press: GestureEvent.Pressed({ ...at, type: pointerType }),
		move: GestureEvent.Moved(at),
		lift: GestureEvent.Lifted({ ...at, onButton }),
		cancel: GestureEvent.Canceled({ id }),
		click: GestureEvent.Clicked(),
	}[type]
}

/** What each happening does, with the state before and after it. */
const play = (happenings: ReadonlyArray<Happening>, pointerType: PointerType) => {
	let state: GestureState = noGesture
	let t = 0

	return Arr.map(happenings, happening => {
		const before = state
		t += happening.after
		const [after, command] = stepGesture(state, eventOf(happening, t, pointerType))
		state = after

		return { happening, before, after, command }
	})
}

const run = (events: ReadonlyArray<GestureEvent>) => {
	let state: GestureState = noGesture

	return Arr.map(events, event => {
		const [next, command] = stepGesture(state, event)
		state = next

		return command
	})
}

const { $is } = GestureCommand

const endsGesture = (command: GestureCommand) =>
	$is("Settle")(command) || $is("Fling")(command) || $is("DoubleTap")(command)

describe("a gesture on the map, whatever happens in whatever order", () => {
	it.prop(
		"ends once, as the last pointer leaves",
		[happeningsArb, Arbitrary.schema(PointerType)],
		([happenings, pointerType]) => {
			for (const { before, after, command } of play(happenings, pointerType))
				expect(endsGesture(command)).toBe(before.pointers.length > 0 && after.pointers.length === 0)
		},
		options,
	)

	it.prop(
		"moves the map only for a pointer that is down",
		[happeningsArb, Arbitrary.schema(PointerType)],
		([happenings, pointerType]) => {
			for (const { happening, before, after, command } of play(happenings, pointerType)) {
				if (Arr.some(before.pointers, ({ id }) => id === happening.id)) continue

				if (happening.type === "press" || happening.type === "click") continue
				expect(command).toEqual(GestureCommand.None())
				expect(after).toBe(before)
			}
		},
		options,
	)

	it.prop(
		"blocks one click after the map was dragged or pinched, and no other",
		[happeningsArb, Arbitrary.schema(PointerType)],
		([happenings, pointerType]) => {
			let hasMoved = false
			let blocks = false

			for (const { happening, before, command } of play(happenings, pointerType)) {
				if (happening.type === "press") {
					blocks = false

					if (Arr.every(before.pointers, ({ id }) => id === happening.id)) hasMoved = false
				}

				hasMoved ||= $is("Drag")(command) || $is("Pinch")(command)

				if (endsGesture(command)) blocks = hasMoved

				if (happening.type !== "click") continue
				expect($is("BlockClick")(command)).toBe(blocks)
				blocks = false
			}
		},
		options,
	)

	it.prop(
		"zooms in on a double tap only when neither tap moved the map",
		[happeningsArb],
		([happenings]) => {
			let hasMoved = false
			let isLastATap = false

			for (const { happening, before, command } of play(happenings, "touch")) {
				if (happening.type === "press" && before.pointers.length === 0) hasMoved = false
				hasMoved ||= $is("Drag")(command) || $is("Pinch")(command)

				if ($is("DoubleTap")(command)) {
					expect(hasMoved || happening.onButton).toBe(false)
					expect(isLastATap).toBe(true)
				}

				if (endsGesture(command) && happening.type === "lift")
					isLastATap = !hasMoved && !happening.onButton && !$is("DoubleTap")(command)
			}
		},
		options,
	)
})

describe("one pointer", () => {
	it.prop(
		"takes the map exactly as far as it goes, once past a click's wobble",
		[pathArb, Arbitrary.schema(PointerType)],
		([path, pointerType]) => {
			const threshold = pointerType === "mouse" ? MOUSE_DRAG_THRESHOLD_PX : TOUCH_DRAG_THRESHOLD_PX
			const start = path[0] ?? { x: 0, y: 0 }

			const commands = run([
				GestureEvent.Pressed({ id: 1, ...start, t: 0, type: pointerType }),
				...Arr.map(path, (at, index) => GestureEvent.Moved({ id: 1, ...at, t: index + 1 })),
			])

			let previous = start
			let travelled = 0

			for (const [index, at] of path.entries()) {
				travelled += Math.hypot(at.x - previous.x, at.y - previous.y)

				expect(commands[index + 1]).toEqual(
					travelled > threshold
						? GestureCommand.Drag({ id: 1, dx: at.x - previous.x, dy: at.y - previous.y })
						: GestureCommand.None(),
				)
				previous = at
			}
		},
		options,
	)

	test("flings at the speed it left with, however slowly it moved before", () => {
		const at = (x: number, t: number) => ({ id: 1, x, y: 0, t })

		const commands = run([
			GestureEvent.Pressed({ ...at(0, 0), type: "touch" }),
			...Arr.map([1, 2, 3, 4, 5], step => GestureEvent.Moved(at(step * 4, step * 100))),
			...Arr.map([1, 2, 3], step => GestureEvent.Moved(at(20 + step * 20, 500 + step * 20))),
			GestureEvent.Lifted({ ...at(80, 565), onButton: false }),
		])

		expect(commands.at(-1)).toEqual(GestureCommand.Fling({ vx: 1, vy: 0 }))
	})
})
