import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Toggle as TogglePrimitive } from "effect/ui/kit"
import { classTable } from "@/utils/class-table"

const base = cn(
	"group/toggle inline-flex items-center justify-center gap-1 rounded-lg text-sm font-medium whitespace-nowrap transition-[transform,color,background-color,border-color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 disabled:active:scale-100 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-pressed:bg-muted motion-reduce:transition-none motion-reduce:active:scale-100 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
)

const variants = classTable({
	default: "bg-transparent",
	outline: "border border-input bg-transparent hover:bg-muted",
})

const sizes = classTable({
	default: "h-8 min-w-8 px-2",
	sm: "h-7 min-w-7 rounded-[min(var(--radius-md),12px)] px-1.5 text-[0.8rem]",
	lg: "h-9 min-w-9 px-2.5",
})

export interface ToggleStyle extends Styled {
	readonly variant?: keyof typeof variants | undefined
	readonly size?: keyof typeof sizes | undefined
}

export const toggleClass = ({
	class: className,
	variant = "default",
	size = "default",
}: ToggleStyle = {}): string => cn(base, variants[variant], sizes[size], className)

export interface ToggleOptions<M> extends ToggleStyle {
	readonly pressed: boolean
	readonly disabled?: boolean | undefined
	/** The message a click sends, given the state it asks for. */
	readonly onToggle: (pressed: boolean) => M
}

export const Toggle = <M>(
	h: Html.H<M>,
	{ variant, size, pressed, disabled = false, onToggle, class: className }: ToggleOptions<M>,
) =>
	TogglePrimitive<M>(h, {
		props: { pressed, disabled },
		onToggle: ({ pressed }) => onToggle(pressed),
	})
		.class(toggleClass({ variant, size, class: className }))
		.attr("data-slot", "toggle")
