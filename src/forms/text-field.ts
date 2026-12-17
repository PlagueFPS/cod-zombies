import type { Validation } from "effect/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Predicate } from "effect"
import { CircleAlert } from "lucide"
import { Icon } from "@/components/icons/icon"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export interface TextFieldOptions<M> {
	readonly id: string
	readonly label: string
	readonly description: string
	readonly placeholder: string
	/** `message` is a text area; the rest are types of `<input>`. */
	readonly type: "text" | "email" | "message"
	readonly required: boolean
	/** Styles a `message`, such as its height while empty. */
	readonly messageClass?: string
	readonly autocomplete?: "email" | undefined
	/** Keeps a line free for the error, so one shown on blur can't push Submit away mid-click. */
	readonly reserveErrorLine: boolean
	readonly state: Validation.Field<string>
	readonly onUpdate: (value: string) => M
	readonly onBlur: M
}

export const TextField = <M>(h: Html.H<M>, options: TextFieldOptions<M>) => {
	const { id, state, type } = options
	const errors = Predicate.isTagged(state, "Invalid") ? state.errors : undefined
	const invalid = errors !== undefined

	const attrs = {
		id,
		name: id,
		placeholder: options.placeholder,
		required: options.required ? "" : undefined,
		"aria-invalid": invalid ? "true" : "false",
		"aria-describedby": `${id}-description`,
	} as const

	const onInput = ({ value }: { readonly value: string }) => options.onUpdate(value)

	const error = errors !== undefined && [
		Icon(h, CircleAlert, cn("size-4 text-destructive")),
		FieldError(h).children(errors[0]),
	]

	return Field(h, { invalid }).children(
		FieldLabel(h, { for: id }).children(options.label),
		type === "message"
			? Textarea(h, { class: options.messageClass })
					.attrs(attrs)
					.value(state.value)
					.on("input", onInput)
					.on("blur", options.onBlur)
			: Input(h, {
					control: h.input
						.attrs({ ...attrs, type, autocomplete: options.autocomplete })
						.value(state.value)
						.on("input", onInput)
						.on("blur", options.onBlur),
				}),
		FieldDescription(h).id(`${id}-description`).children(options.description),
		(options.reserveErrorLine || invalid) &&
			h.div
				.class(
					cn(
						options.reserveErrorLine
							? "flex min-h-5 items-center gap-2"
							: "flex items-center gap-2",
					),
				)
				.children(error),
	)
}
