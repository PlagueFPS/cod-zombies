import type { Drawn } from "@/types/view"
import { cn } from "cn"
import { Option, Predicate, Schema } from "effect"
import { Command, Component, UiSchema, Validation } from "effect/ui"
import { Html } from "effect/ui/html"
import { ToastProvider } from "effect/ui/kit"
import { Send } from "lucide"
import { Icon } from "@/components/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip } from "@/components/ui/tooltip"
import { FormResult } from "@/forms/api"
import { formToast } from "@/forms/form-toast"
import { requiredEmail } from "@/forms/rules"
import { FormSubmission, SendForm } from "@/forms/send-form"

const EmailValidation = Validation.make({ email: requiredEmail }, { mode: "onBlur" })

const emptyForm = EmailValidation.init({ email: "" })

const EmailFormModel = Schema.Struct({ sending: Schema.Boolean, form: EmailValidation.State })

const EmailFormMessage = UiSchema.TaggedEnum({
	ChangedEmail: { value: Schema.String },
	LeftEmail: {},
	SubmittedForm: {},
	CompletedSend: { result: FormResult },
})

/** One email field and a button: both newsletter forms, which only differ in what they send and how they look. */
const emailForm = (
	name: "Subscribe" | "Unsubscribe",
	view: (
		h: Html.H<typeof EmailFormMessage.Type>,
		options: {
			readonly id: string
			readonly control: Html.VoidElement<
				typeof EmailFormMessage.Type,
				never,
				any,
				HTMLInputElement,
				"input"
			>
			readonly sending: boolean
			readonly error: string | undefined
		},
	) => Drawn<typeof EmailFormMessage.Type>,
) =>
	Html.component({
		name: `${name}Form`,
		model: EmailFormModel,
		message: EmailFormMessage,
		restore: false,
	})
		.make({
			init: () => ({ sending: false, form: emptyForm }),
			update: {
				ChangedEmail: ($, { value }) => $.evolve({ form: EmailValidation.change("email", value) }),
				LeftEmail: $ => $.evolve({ form: EmailValidation.blur("email") }),
				SubmittedForm: $ => {
					if ($.model.sending) return $.model

					const form = EmailValidation.submit($.model.form)

					return Option.match(EmailValidation.validate(form).value, {
						onNone: () => $.evolve({ form }),
						onSome: ({ email }) =>
							$.evolve({ form, sending: true }).run(
								SendForm.make({ submission: FormSubmission[name]({ email }) }).pipe(
									Command.map(result => EmailFormMessage.CompletedSend({ result })),
								),
							),
					})
				},
				CompletedSend: ($, { result }) =>
					$.evolve({
						sending: false,
						form: result.success || name === "Unsubscribe" ? emptyForm : $.model.form,
					}).send(
						ToastProvider,
						formToast(name, result, {
							sent: "We've received your request",
							failed:
								name === "Subscribe"
									? "Failed to subscribe to newsletter"
									: "Failed to send confirmation email!",
						}),
					),
			},
			view: (h, { form, sending }) => {
				const { email } = EmailValidation.validate(form).fields
				const id = h.id("email")

				return view(h, {
					id,
					sending,
					error: Predicate.isTagged(email, "Invalid") ? email.errors[0] : undefined,
					control: h.input
						.attrs({
							id,
							name: "email",
							type: "email",
							required: "",
							autocomplete: "email",
							placeholder: "you@example.com",
							"aria-invalid": Predicate.isTagged(email, "Invalid") ? "true" : "false",
						})
						.value(email.value)
						.on("input", ({ value }) => EmailFormMessage.ChangedEmail({ value }))
						.on("blur", EmailFormMessage.LeftEmail())
						.on("keydown", ({ key, ctrl, meta }) =>
							key === "Enter" && (ctrl || meta) ? EmailFormMessage.SubmittedForm() : undefined,
						),
				})
			},
		})
		.pipe(Component.provide(SendForm.layer))

/** The newsletter sign-up in the footer. */
export const SubscribeForm = emailForm("Subscribe", (h, { id, control, sending, error }) =>
	h.form
		.class("w-full")
		.on("submit", EmailFormMessage.SubmittedForm())
		.children(
			FieldGroup(h).children(
				Field(h, { invalid: error !== undefined }).children(
					FieldLabel(h, { for: id, class: "sr-only" }).children("Email Address"),
					InputGroup(h).children(
						InputGroupInput(h, { control }),
						InputGroupAddon(h).children(
							Tooltip(h, {
								trigger: InputGroupButton(h)
									.attr("type", "submit")
									.disabled(sending)
									.children(
										// The label keeps its place while pending and the spinner sits over it, so the button never resizes.
										h.span
											.class("relative inline-flex items-center justify-center")
											.children(
												h.span.class(cn({ invisible: sending })).children("Subscribe"),
												sending && Spinner(h, { class: "absolute" }),
											),
									),
								content: TooltipShortcut(h, { keys: "Mod+Enter" }),
							}),
						),
					),
					error !== undefined && FieldError(h).children(error),
				),
			),
		),
)

/** The form of the unsubscribe page, which sends a confirmation link. */
export const UnsubscribeForm = emailForm("Unsubscribe", (h, { id, control, sending, error }) =>
	h.form
		.class("w-full space-y-4")
		.on("submit", EmailFormMessage.SubmittedForm())
		.children(
			h.div
				.class("space-y-2")
				.children(
					FieldGroup(h).children(
						Field(h, { invalid: error !== undefined }).children(
							FieldLabel(h, { for: id, class: "sr-only" }).children("Email address"),
							Input(h, { control }),
							error !== undefined && FieldError(h).children(error),
						),
					),
				),
			Button(h, { class: "w-fit gap-2" })
				.attr("type", "submit")
				.disabled(sending)
				.children(
					sending
						? [Spinner(h), "Sending..."]
						: [Icon(h, Send, "size-4"), h.span("Send Unsubscribe Link")],
				),
		),
)
