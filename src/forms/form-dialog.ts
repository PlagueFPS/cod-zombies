import type { FormSubmission } from "@/forms/send-form"
import { cn } from "cn"
import { Array as Arr, Option, Record as Rec, Schema } from "effect"
import { Command, Component, UiSchema, Validation } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { ToastProvider } from "effect/ui/kit"
import { Send } from "lucide"
import { Icon } from "@/components/icons/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip } from "@/components/ui/tooltip"
import { FormResult } from "@/forms/api"
import { formToast } from "@/forms/form-toast"
import { SendForm, sendFormLayer } from "@/forms/send-form"
import { TextField, type TextFieldOptions } from "@/forms/text-field"

interface FormField
	extends
		Omit<TextFieldOptions<never>, "id" | "state" | "required" | "onUpdate" | "onBlur">,
		Pick<Validation.FieldOptions<Schema.String, Record<string, string>>, "rules"> {
	/** The error of an empty field. Leave it out for an optional one. */
	readonly requiredError?: string
}

interface FormDialogOptions<Name extends string> {
	readonly name: string
	readonly title: string
	readonly description: string
	readonly hideDescription?: boolean
	readonly fields: { readonly [K in Name]: FormField }
	readonly toSubmission: (values: { readonly [K in Name]: string }) => FormSubmission
	readonly submitLabel: string
	readonly pendingLabel: string
	readonly sentTitle: string
	readonly failedTitle: string
}

export const FormDialogEvents = UiSchema.TaggedEnum({ RequestedClose: {} })

const FormDialogMessage = UiSchema.TaggedEnum({
	Toggled: { open: Schema.Boolean },
	Closed: {},
	ChangedField: { name: Schema.String, value: Schema.String },
	LeftField: { name: Schema.String },
	SubmittedForm: {},
	CompletedSend: { result: FormResult },
})

export const makeFormDialog = <const Name extends string>(options: FormDialogOptions<Name>) => {
	const fields: Record<string, FormField> = options.fields

	const validation = Validation.make(
		Rec.map(fields, ({ requiredError, rules }) => ({ required: requiredError, rules })),
		{ mode: "onBlur" },
	)

	const emptyForm = () => validation.init(Rec.map(fields, () => ""))

	return Html.component({
		name: `${options.name}Dialog`,
		props: Schema.Struct({ open: Schema.Boolean, id: Schema.String }),
		model: Schema.Struct({ sending: Schema.Boolean, form: validation.State }),
		message: FormDialogMessage,
		events: FormDialogEvents,
		restore: false,
	})
		.make({
			init: () => ({ sending: false, form: emptyForm() }),
			onPropsChange: ({ open }, previous) =>
				previous.open && !open ? FormDialogMessage.Closed() : undefined,
			update: {
				Toggled: ($, { open }) => (open ? $.model : $.emit(FormDialogEvents.RequestedClose())),
				Closed: $ => $.evolve({ form: emptyForm() }),
				ChangedField: ($, { name, value }) => $.evolve({ form: validation.change(name, value) }),
				LeftField: ($, { name }) => $.evolve({ form: validation.blur(name) }),
				SubmittedForm: $ => {
					if ($.model.sending) return $.model

					const form = validation.submit($.model.form)

					return Option.match(validation.validate(form).value, {
						onNone: () => $.evolve({ form }),
						onSome: values =>
							$.evolve({ form, sending: true }).run(
								SendForm.make({
									// SAFETY: the form was made with exactly these fields.
									submission: options.toSubmission(values as { readonly [K in Name]: string }),
								}).pipe(Command.map(result => FormDialogMessage.CompletedSend({ result }))),
							),
					})
				},
				CompletedSend: ($, { result }) => {
					const sent = $.evolve({ sending: false })

					return (result.success ? sent.emit(FormDialogEvents.RequestedClose()) : sent).send(
						ToastProvider,
						formToast(options.name, result, {
							sent: options.sentTitle,
							failed: options.failedTitle,
						}),
					)
				},
			},
			subscriptions: ({ props }) => [
				HtmlSubscription.shortcuts(
					props.open
						? [
								{
									key: "Enter",
									mod: true,
									whileTyping: true,
									whileModal: true,
									message: FormDialogMessage.SubmittedForm(),
								},
							]
						: [],
				),
			],
			view: (h, { sending, form }) => {
				const validated = validation.validate(form)

				return Dialog(h, {
					id: h.props.id,
					open: h.props.open,
					onToggle: open => FormDialogMessage.Toggled({ open }),
					title: options.title,
					description: options.description,
					hideDescription: options.hideDescription ?? false,
					class: cn("rounded-lg"),
					content: h.form
						.class(cn("flex w-full flex-col"))
						.on("submit", FormDialogMessage.SubmittedForm())
						.children(
							h.div.class(cn("space-y-6 pb-4")).children(
								FieldGroup(h).children(
									...Arr.map(Rec.toEntries(fields), ([name, field]) => {
										const state = validated.fields[name]

										return (
											state !== undefined &&
											TextField(h, {
												...field,
												id: h.id(name),
												required: field.requiredError !== undefined,
												state,
												onUpdate: value => FormDialogMessage.ChangedField({ name, value }),
												onBlur: FormDialogMessage.LeftField({ name }),
											}).key(name)
										)
									}),
								),
							),
							h.div.class(cn("mt-4 flex items-center justify-between")).children(
								Button(h, { variant: "destructive" })
									.on("click", FormDialogMessage.Toggled({ open: false }))
									.children("Cancel"),
								Tooltip(h, {
									side: "bottom",
									trigger: Button(h)
										.attr("type", "submit")
										.disabled(sending)
										.children(
											sending
												? [Spinner(h), options.pendingLabel]
												: h.span
														.class(cn("flex items-center justify-center gap-2 font-medium"))
														.children(
															Icon(h, Send, cn("size-4")),
															h.span.children(options.submitLabel),
														),
										),
									content: TooltipShortcut(h, { keys: "Mod+Enter" }),
								}),
							),
						),
				})
			},
		})
		.pipe(Component.provide(sendFormLayer))
}
