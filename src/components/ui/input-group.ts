import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Input, type InputOptions } from "@/components/ui/input"

export const InputGroup = <M>(h: Html.H<M>) =>
	h.div
		.class(
			cn(
				"group/input-group relative flex h-8 w-full min-w-0 items-center rounded-lg border border-input transition-colors outline-none has-disabled:bg-input/50 has-disabled:opacity-50 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-[3px] has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-[3px] has-[[data-slot][aria-invalid=true]]:ring-destructive/20 dark:bg-input/30 dark:has-disabled:bg-input/80 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=inline-end]]:[&>input]:pr-1.5",
			),
		)
		.attrs({ "data-slot": "input-group", role: "group" })

export const InputGroupInput = <M>(h: Html.H<M>, { control }: Pick<InputOptions<M>, "control">) =>
	Input(h, {
		control,
		class: cn(
			"flex-1 rounded-sm border-0 bg-transparent pr-20 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent",
		),
	}).attr("data-slot", "input-group-control")

export const InputGroupAddon = <M>(h: Html.H<M>) =>
	h.div
		.class(
			cn(
				"order-last flex h-auto cursor-text items-center justify-center gap-2 py-1.5 pr-2 text-sm font-medium text-muted-foreground select-none group-data-[disabled=true]/input-group:opacity-50 has-[button]:mr-[-0.3rem] has-[>kbd]:mr-[-0.15rem] [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4",
			),
		)
		.attrs({ role: "group", "data-slot": "input-group-addon", "data-align": "inline-end" })

export const InputGroupButton = <M>(h: Html.H<M>) =>
	Button(h, {
		class: cn(
			"flex h-6 items-center gap-1 rounded-[calc(var(--radius)-3px)] px-1.5 text-sm shadow-none [&>svg:not([class*='size-'])]:size-3.5",
		),
	})
