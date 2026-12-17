import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Label } from "@/components/ui/label"

export const FieldGroup = <M>(h: Html.H<M>) =>
	h.div
		.class(cn("group/field-group @container/field-group flex w-full flex-col gap-5"))
		.attr("data-slot", "field-group")

export const Field = <M>(h: Html.H<M>, { invalid }: { readonly invalid: boolean }) =>
	h.div
		.class(
			cn(
				"group/field flex w-full flex-col gap-2 data-[invalid=true]:text-destructive [&>*]:w-full [&>.sr-only]:w-auto",
			),
		)
		.attrs({ role: "group", "data-slot": "field", "data-invalid": String(invalid) })

export const FieldLabel = <M>(
	h: Html.H<M>,
	{ for: control, class: className }: Styled & { readonly for: string },
) =>
	Label(h, { class: cn("group/field-label peer/field-label flex w-fit leading-snug", className) })
		.attr("data-slot", "field-label")
		.attr("for", control)

export const FieldDescription = <M>(h: Html.H<M>) =>
	h.p
		.class(
			cn(
				"text-left text-sm leading-normal font-normal text-muted-foreground last:mt-0 nth-last-2:-mt-1 [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
			),
		)
		.attr("data-slot", "field-description")

export const FieldError = <M>(h: Html.H<M>) =>
	h.div
		.class(cn("text-sm font-normal text-destructive"))
		.attrs({ role: "alert", "data-slot": "field-error" })
