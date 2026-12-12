import type { FormSubmission } from "@/forms/send-form"
import type { Drawn } from "@/types/view"
import type { Scope } from "effect"
import { Array as Arr, Option, Record as Rec, Schema, String as Str } from "effect"
import { Command, Component, UiSchema, Validation } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { DialogTrigger, ToastProvider } from "effect/ui/kit"
import { Send } from "lucide"
import { Icon } from "@/components/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip } from "@/components/ui/tooltip"
import { FormResult } from "@/forms/api"
import { formToast } from "@/forms/form-toast"
import { SendForm } from "@/forms/send-form"
import { TextField, type TextFieldOptions } from "@/forms/text-field"

interface FormField
	extends
		Omit<TextFieldOptions<never>, "id" | "state" | "required" | "onUpdate" | "onBlur">,
		Pick<Validation.FieldOptions<Schema.String, Record<string, string>>, "rules"> {
	/** The error of an empty field. Leave it out for an optional one. */
	readonly requiredError?: string
}

type FormButton<M> = Html.Element<M, Scope.Scope, any, any, "button">

interface FormDialogOptions<Name extends string> {
	readonly name: string
	readonly title: string
	readonly description: string
	readonly hideDescription?: boolean
	readonly hotkey: string
	readonly fields: { readonly [K in Name]: FormField }
	readonly toSubmission: (values: { readonly [K in Name]: string }) => FormSubmission
	readonly submitLabel: string
	readonly pendingLabel: string
	readonly sentTitle: string
	readonly failedTitle: string
	/** The button on the page, given the class its place asks for. */
	readonly trigger: <M>(
		h: Html.H<M>,
		button: {
			readonly class: string | undefined
			/** Makes the button open the dialog. */
			readonly opens: (button: FormButton<M>) => FormButton<M>
		},
	) => Drawn<M>
}

const FormDialogMessage = UiSchema.TaggedEnum({
	Toggled: { open: Schema.Boolean },
	ChangedField: { name: Schema.String, value: Schema.String },
	LeftField: { name: Schema.String },
	SubmittedForm: {},
	CompletedSend: { result: FormResult },
})

/** A button that opens a form in a dialog. Closing the dialog clears the form. */
export const makeFormDialog = <const Name extends string>(options: FormDialogOptions<Name>) => {
	const fields: Record<string, FormField> = options.fields

	const validation = Validation.make(
		Rec.map(fields, ({ requiredError, rules }) => ({ required: requiredError, rules })),
		{ mode: "onBlur" },
	)

	const emptyForm = () => validation.init(Rec.map(fields, () => ""))

	return Html.component({
		name: options.name,
		props: Schema.Struct({ class: Schema.optional(Schema.String) }),
		model: Schema.Struct({
			open: Schema.Boolean,
			sending: Schema.Boolean,
			form: validation.State,
		}),
		message: FormDialogMessage,
		restore: false,
	})
		.make({
			init: () => ({ open: false, sending: false, form: emptyForm() }),
			update: {
				Toggled: ($, { open }) => $.evolve({ open, form: open ? $.model.form : emptyForm() }),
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
				CompletedSend: ($, { result }) =>
					$.evolve({
						sending: false,
						open: result.success ? false : $.model.open,
						form: result.success ? emptyForm() : $.model.form,
					}).send(
						ToastProvider,
						formToast(options.name, result, {
							sent: options.sentTitle,
							failed: options.failedTitle,
						}),
					),
			},
			subscriptions: ({ model }) => [
				HtmlSubscription.shortcuts([
					{
						key: Str.toLowerCase(options.hotkey),
						message: FormDialogMessage.Toggled({ open: !model.open }),
						whileModal: model.open,
					},
					...(model.open
						? [
								{
									key: "Enter",
									mod: true,
									whileTyping: true,
									whileModal: true,
									message: FormDialogMessage.SubmittedForm(),
								},
							]
						: []),
				]),
			],
			view: (h, { open, sending, form }) => {
				const validated = validation.validate(form)
				const popupId = h.id("dialog")

				return h.div.class("flex items-center justify-center").children(
					options.trigger(h, {
						class: h.props.class,
						opens: element =>
							DialogTrigger(h, {
								element,
								props: { open, popupId },
								onPress: FormDialogMessage.Toggled({ open: true }),
							}),
					}),
					Dialog(h, {
						id: popupId,
						open,
						onToggle: open => FormDialogMessage.Toggled({ open }),
						title: options.title,
						description: options.description,
						hideDescription: options.hideDescription ?? false,
						class: "rounded-lg",
						content: h.form
							.class("flex w-full flex-col")
							.on("submit", FormDialogMessage.SubmittedForm())
							.children(
								h.div.class("space-y-6 pb-4").children(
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
								h.div.class("mt-4 flex items-center justify-between").children(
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
															.class("flex items-center justify-center gap-2 font-medium")
															.children(
																Icon(h, Send, "size-4"),
																h.span.children(options.submitLabel),
															),
											),
										content: TooltipShortcut(h, { keys: "Mod+Enter" }),
									}),
								),
							),
					}),
				)
			},
		})
		.pipe(Component.provide(SendForm.layer))
}
