import type { Styled } from "@/types/ui"
import type { Slot } from "@/types/ui"
import { cn } from "cn"
import { Schema, String as Str, Number as Num } from "effect"
import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { type IconNode, Copy, Minus, Plus, RotateCcw } from "lucide"
import { CopyStatus, copyStatusClass, CopyStatusIcon, CopyText } from "@/components/copy-feedback"
import { Icon } from "@/components/icons/icon"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { classTable } from "@/utils/class-table"

/** Resets the `p` and `li` margins that guide prose gives everything inside it. */
export const SolverCard = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	Card(h, {
		class: cn(
			"mx-auto my-6 w-full gap-5 border border-border/80 bg-card/60 py-5 shadow-sm ring-1 ring-border/40 dark:bg-card/40 dark:shadow-none [&_li]:m-0 [&_p]:m-0 [&_p]:tracking-normal [&_ul]:m-0",
			className,
		),
	})

interface SolverHeaderOptions<M> {
	readonly title: string
	readonly description?: string
	readonly badge?: Slot<M>
}

export const SolverHeader = <M>(
	h: Html.H<M>,
	{ title, description, badge }: SolverHeaderOptions<M>,
) =>
	CardHeader(h, {
		class: cn("items-center justify-items-center gap-1.5 px-5 text-center"),
	}).children(
		badge !== undefined &&
			h.span
				.class(
					cn(
						"text-[11px] font-semibold tracking-[0.1em] text-brand-700 uppercase dark:text-brand-500",
					),
				)
				.children(badge),
		CardTitle(h, {
			class: cn("text-lg font-semibold tracking-tight text-balance sm:text-xl"),
		}).children(title),
		description !== undefined &&
			CardDescription(h, { class: cn("max-w-lg text-base text-pretty") }).children(description),
	)

export type SolverResultTone = "idle" | "solved" | "warning" | "error"

const toneStyles = classTable({
	idle: "border-dashed border-border/80 bg-muted/30 dark:bg-muted/15",
	solved:
		"animate-solver-reveal border-primary/35 bg-primary/[0.06] motion-reduce:animate-none dark:bg-primary/[0.09]",
	warning: "border-warning/35 bg-warning/10",
	error:
		"border-destructive/35 bg-destructive/10 dark:border-destructive/40 dark:bg-destructive/15",
} satisfies Record<SolverResultTone, string>)

const labelToneStyles = classTable({
	idle: "text-muted-foreground",
	solved: "text-primary",
	warning: "text-warning-foreground",
	error: "text-destructive",
} satisfies Record<SolverResultTone, string>)

interface SolverResultOptions<M> extends Styled {
	readonly tone?: SolverResultTone
	readonly label?: string
	readonly actions?: ReadonlyArray<Slot<M>>
	readonly content: Slot<M>
}

export const SolverResult = <M>(
	h: Html.H<M>,
	{ tone = "idle", label, actions = [], content, class: className }: SolverResultOptions<M>,
) => {
	const hasActions = actions.length > 0

	return h.div
		.class(
			cn(
				"rounded-xl border px-4 py-3.5 transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
				toneStyles[tone],
				className,
			),
		)
		.attr("aria-live", "polite")
		.children(
			label !== undefined &&
				h.div
					.class(cn("mb-2 flex items-center justify-between gap-2"))
					.children(
						h.span
							.class(
								cn(
									"text-xs font-semibold tracking-wider uppercase",
									!hasActions && "mx-auto",
									labelToneStyles[tone],
								),
							)
							.children(label),
						hasActions && h.div.class(cn("flex items-center gap-1")).children(...actions),
					),
			content,
		)
}

/** The line a solver shows while it has no answer. */
export const SolverPrompt = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.p.class(cn("text-center text-sm text-muted-foreground", className))

const CopyCodeMessage = UiSchema.TaggedEnum({
	ClickedCopy: {},
	ChangedStatus: { status: CopyStatus },
})

export const CopyCodeButton = Html.component({
	name: "CopyCodeButton",
	props: Schema.Struct({ value: Schema.String, label: Schema.optional(Schema.String) }),
	model: Schema.Struct({ status: CopyStatus }),
	message: CopyCodeMessage,
	restore: false,
}).make({
	init: () => ({ status: "idle" as const }),
	update: {
		ClickedCopy: $ =>
			$.run(
				CopyText.make({ text: $.props.value }).pipe(
					Command.map(status => CopyCodeMessage.ChangedStatus({ status })),
				),
			),
		ChangedStatus: ($, { status }) => $.evolve({ status }),
	},
	view: (h, { status }) =>
		h.div.class(cn("contents")).children(
			Button(h, {
				variant: "ghost",
				size: "xs",
				class: cn(
					"gap-1 text-muted-foreground hover:bg-background/70 hover:text-foreground",
					copyStatusClass(status),
				),
			})
				.attr("aria-label", h.props.label ?? "Copy code")
				.on("click", CopyCodeMessage.ClickedCopy())
				.children(
					CopyStatusIcon(h, { status, icon: Copy, class: cn("size-3") }),
					h.span.children({ idle: "Copy", copied: "Copied", failed: "Failed" }[status]),
				),
			h.span
				.class(cn("sr-only"))
				.attr("role", "status")
				.children({ idle: "", copied: "Copied", failed: "Couldn't copy" }[status]),
		),
})

export const SolverResetButton = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	Button(h, {
		variant: "outline",
		size: "sm",
		class: cn(
			"gap-1.5 text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive",
			className,
		),
	}).children(Icon(h, RotateCcw, cn("size-3.5")), "Reset")

export const SolverResultReset = <M>(h: Html.H<M>) =>
	SolverResetButton(h, { class: cn("h-6 px-2 text-xs") })

interface SolverNumberInputOptions<M> extends Styled {
	readonly id: string
	readonly name: string
	readonly label: string
	readonly value: string
	readonly onUpdate: (value: string) => M
	readonly placeholder?: string
	readonly min?: number
	readonly max?: number | undefined
	readonly step?: number
}

interface StepperBounds {
	readonly min: number
	readonly max: number | undefined
	readonly step: number
}

/** What the `-` and `+` buttons do to the input text `value`. */
const numberStepper = (
	value: string,
	{ min, max = Number.POSITIVE_INFINITY, step }: StepperBounds,
) => {
	const parsed = Str.isEmpty(Str.trim(value)) ? Number.NaN : Number(value)
	const hasNumber = Number.isFinite(parsed)
	// Stepping up from an empty input lands on the minimum.
	const base = hasNumber ? parsed : min - step
	const clamp = (next: number) => String(Num.clamp(next, { minimum: min, maximum: max }))

	return {
		canDecrement: hasNumber && parsed > min,
		canIncrement: !hasNumber || parsed < max,
		decremented: clamp(base - step),
		incremented: clamp(base + step),
	}
}

export const SolverNumberInput = <M>(
	h: Html.H<M>,
	{
		id,
		name,
		label,
		value,
		onUpdate,
		placeholder,
		min = 0,
		max,
		step = 1,
		class: className,
	}: SolverNumberInputOptions<M>,
) => {
	const { canDecrement, canIncrement, decremented, incremented } = numberStepper(value, {
		min,
		max,
		step,
	})

	const stepButton = (
		icon: IconNode,
		options: {
			readonly label: string
			readonly enabled: boolean
			readonly next: string
			readonly side: string
		},
	) =>
		h.button
			.class(
				cn(
					"flex w-7 shrink-0 items-center justify-center border-border/60 text-muted-foreground transition-[transform,color,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none active:scale-[0.92] disabled:pointer-events-none disabled:opacity-30 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 sm:w-8 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-muted/60 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
					options.side,
				),
			)
			.attrs({ type: "button", tabindex: "-1", "aria-label": `${options.label} ${label}` })
			.disabled(!options.enabled)
			.on("click", onUpdate(options.next))
			.children(Icon(h, icon, cn("size-3.5")))

	return h.div
		.class(
			cn(
				"group/stepper flex h-11 w-full items-stretch overflow-hidden rounded-xl border border-input bg-background/80 shadow-xs/5 ring-ring/24 transition-[border-color,box-shadow,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] focus-within:border-ring focus-within:ring-[3px] dark:bg-input/32",
				className,
			),
		)
		.children(
			stepButton(Minus, {
				label: "Decrease",
				enabled: canDecrement,
				next: decremented,
				side: "border-r",
			}),
			h.input
				.class(
					cn(
						"w-full min-w-0 flex-1 appearance-none bg-transparent px-1 text-center font-mono text-lg font-semibold text-foreground tabular-nums outline-none placeholder:text-muted-foreground/50 sm:text-xl [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
					),
				)
				.attrs({
					type: "number",
					inputmode: "numeric",
					id,
					name,
					placeholder,
					autocomplete: "off",
					min: String(min),
					max: max === undefined ? undefined : String(max),
					step: String(step),
				})
				.value(value)
				.on("input", ({ value }) => onUpdate(value)),
			stepButton(Plus, {
				label: "Increase",
				enabled: canIncrement,
				next: incremented,
				side: "border-l",
			}),
		)
}

/** What a player types into a number field, when it counts something. */
export const PositiveWholeNumber = Schema.FiniteFromString.pipe(
	Schema.check(Schema.isInt(), Schema.isGreaterThan(0)),
)

export const SolverNumberField = <M>(
	h: Html.H<M>,
	{ title, ...input }: SolverNumberInputOptions<M> & { readonly title: string },
) =>
	h.div.class(cn("flex flex-col items-center gap-1.5")).children(
		Label(h, {
			class: cn("text-xs font-semibold tracking-wider text-muted-foreground uppercase"),
		})
			.attr("for", input.id)
			.children(title),
		SolverNumberInput(h, input),
	)

/** The classes of a choice button: its resting look, and the accent while it is picked. */
export const choiceClass = (picked: boolean, className: string) =>
	cn(
		"rounded-xl border-border/80 bg-background/60",
		className,
		"hover:border-foreground/25 hover:bg-muted/60",
		picked &&
			"border-primary/70 bg-primary/12 shadow-xs ring-1 ring-primary/30 hover:bg-primary/15 aria-pressed:border-primary/70 aria-pressed:bg-primary/12",
	)
