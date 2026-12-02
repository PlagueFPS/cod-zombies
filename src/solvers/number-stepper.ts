import { String as Str } from "effect"

export interface NumberStepperBounds {
	readonly min: number
	readonly max?: number | undefined
	readonly step: number
}

export interface NumberStepper {
	readonly canDecrement: boolean
	readonly canIncrement: boolean
	readonly decremented: string
	readonly incremented: string
}

/** What the `-` and `+` buttons do to the input text `value`. */
export function numberStepper(
	value: string,
	{ min, max = Number.POSITIVE_INFINITY, step }: NumberStepperBounds,
): NumberStepper {
	const parsed = Str.isEmpty(Str.trim(value)) ? Number.NaN : Number(value)
	const hasNumber = Number.isFinite(parsed)
	// Stepping up from an empty input lands on the minimum.
	const base = hasNumber ? parsed : min - step
	const clamp = (next: number) => String(Math.min(max, Math.max(min, next)))

	return {
		canDecrement: hasNumber && parsed > min,
		canIncrement: !hasNumber || parsed < max,
		decremented: clamp(base - step),
		incremented: clamp(base + step),
	}
}
