/** @vitest-environment happy-dom */

import { layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { TestClock } from "effect/testing"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing"
import { TestHost } from "effect/ui/testing"
import { afterEach, expect, vi } from "vite-plus/test"
import { CopyCodeButton, SolverNumberInput } from "@/components/solvers/solver-primitives"
import { button, field } from "./reading"

type ClipboardWriter = Pick<Clipboard, "writeText">

const setClipboard = (clipboard: ClipboardWriter | undefined) =>
	Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true })

const failures: ReadonlyArray<readonly [string, ClipboardWriter | undefined]> = [
	["the Clipboard API is missing", undefined],
	["the browser denies the write", { writeText: () => Promise.reject(new Error("denied")) }],
]

const status = HtmlLocator.role("status")

const copy = button("Copy code")

afterEach(() => {
	Reflect.deleteProperty(navigator, "clipboard")
})

layer(TestHost.layer(), { buildPerTest: true })("CopyCodeButton", it => {
	for (const [name, clipboard] of failures) {
		it.effect(`reports failure when ${name}`, () =>
			Effect.gen(function* () {
				setClipboard(clipboard)
				const play = yield* HtmlPlay.make(CopyCodeButton, { value: "123" })
				yield* play.click(copy)
				yield* play.expect(copy).toHaveText("Failed")
				yield* play.expect(status).toHaveText("Couldn't copy")
			}),
		)
	}

	it.effect("shows Copied for 3 seconds, counted from the last copy", () =>
		Effect.gen(function* () {
			const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
			setClipboard({ writeText })
			const play = yield* HtmlPlay.make(CopyCodeButton, { value: "123" })
			yield* play.click(copy)
			expect(writeText).toHaveBeenCalledWith("123")
			yield* play.expect(copy).toHaveText("Copied")
			yield* play.expect(status).toHaveText("Copied")

			yield* TestClock.adjust("2 seconds")
			yield* play.click(copy)
			yield* TestClock.adjust("2 seconds")
			yield* play.expect(copy).toHaveText("Copied")

			yield* TestClock.adjust("1 second")
			yield* play.expect(copy).toHaveText("Copy")
			yield* play.expect(status).toHaveText("")
		}),
	)
})

const ChangedNumber = UiSchema.TaggedEnum({ Changed: { value: Schema.String } })

const NumberInput = Html.component({
	name: "NumberInput",
	props: Schema.Struct({
		initial: Schema.String,
		min: Schema.Finite,
		max: Schema.optional(Schema.Finite),
	}),
	model: Schema.String,
	message: ChangedNumber,
}).make({
	init: ({ props }) => props.initial,
	update: { Changed: (_, { value }) => value },
	view: (h, value) =>
		SolverNumberInput(h, {
			id: "number",
			name: "number",
			label: "Number",
			value,
			onUpdate: value => ChangedNumber.Changed({ value }),
			min: h.props.min,
			max: h.props.max,
		}),
})

layer(TestHost.layer(), { buildPerTest: true })("SolverNumberInput", it => {
	const number = field("number")
	const increase = button("Increase Number")
	const decrease = button("Decrease Number")

	it.effect("starts at the minimum, steps within bounds, and disables at each end", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(NumberInput, { initial: "", min: 0, max: 2 })
			yield* play.expect(decrease).toBeDisabled()
			yield* play.click(increase)
			yield* play.expect(number).toHaveValue("0")
			yield* play.click(increase)
			yield* play.click(increase)
			yield* play.expect(number).toHaveValue("2")
			yield* play.expect(increase).toBeDisabled()
			yield* play.click(decrease)
			yield* play.expect(number).toHaveValue("1")
		}),
	)

	it.effect("clamps an out-of-range value to the maximum", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(NumberInput, { initial: "50", min: 0, max: 2 })
			yield* play.click(decrease)
			yield* play.expect(number).toHaveValue("2")
		}),
	)

	it.effect("clamps a value below the minimum up to it", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(NumberInput, { initial: "-50", min: 0, max: 2 })
			yield* play.expect(decrease).toBeDisabled()
			yield* play.click(increase)
			yield* play.expect(number).toHaveValue("0")
		}),
	)

	it.effect("has no ceiling without a maximum", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(NumberInput, { initial: "50", min: 1 })
			yield* play.click(increase)
			yield* play.expect(number).toHaveValue("51")
		}),
	)
})
