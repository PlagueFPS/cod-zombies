import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export interface InputOptions<M> extends Styled {
	/** The `<input>` itself, with its attributes and handlers. */
	readonly control: Html.VoidElement<M, never, any, HTMLInputElement, "input">
	readonly size?: "default" | "lg"
}

/** A text input in its frame. `class` styles the frame. */
export const Input = <M>(
	h: Html.H<M>,
	{ control, size = "default", class: className }: InputOptions<M>,
) =>
	h.span
		.class(
			cn(
				"relative inline-flex w-full rounded-lg border border-input bg-background text-base text-foreground shadow-xs/5 ring-ring/24 transition-shadow not-dark:bg-clip-padding before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-lg)-1px)] not-has-disabled:not-has-focus-visible:not-has-aria-invalid:before:shadow-[0_1px_--theme(--color-black/4%)] has-autofill:bg-foreground/4 has-focus-visible:border-ring has-focus-visible:ring-[3px] has-disabled:opacity-64 has-aria-invalid:border-destructive/36 has-focus-visible:has-aria-invalid:border-destructive/64 has-focus-visible:has-aria-invalid:ring-destructive/16 has-[:disabled,:focus-visible,[aria-invalid]]:shadow-none sm:text-sm dark:bg-input/32 dark:not-has-disabled:not-has-focus-visible:not-has-aria-invalid:before:shadow-[0_-1px_--theme(--color-white/6%)] dark:has-autofill:bg-foreground/8 dark:has-aria-invalid:ring-destructive/24",
				className,
			),
		)
		.attrs({ "data-size": size, "data-slot": "input-control" })
		.children(
			control
				.class(
					cn(
						"w-full min-w-0 rounded-[inherit] px-[calc(--spacing(3)-1px)] outline-none [transition:background-color_5000000s_ease-in-out_0s] placeholder:text-muted-foreground/72",
						size === "lg"
							? "h-9.5 leading-9.5 sm:h-8.5 sm:leading-8.5"
							: "h-8.5 leading-8.5 sm:h-7.5 sm:leading-7.5",
					),
				)
				.attr("data-slot", "input"),
		)
