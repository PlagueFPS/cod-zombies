import type { Drawn } from "@/types/view"
import { Effect, Option, Predicate, Schema } from "effect"
import { Command, Component, Mount, UiSchema, Validation } from "effect/ui"
import { Html } from "effect/ui/html"
import { ToastProvider } from "effect/ui/kit"
import { Send } from "lucide"
import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { FormResult } from "@/forms/api"
import { formToast } from "@/forms/form-toast"
import { requiredEmail } from "@/forms/rules"
import { FormSubmission, SendForm } from "@/forms/send-form"
import { emailAttrs, SubscribeView } from "@/forms/subscribe-view"

const EmailValidation = Validation.make({ email: requiredEmail }, { mode: "onBlur" })

const emptyForm = EmailValidation.init({ email: "" })

/** Takes focus over from the stand-in the form replaced. */
const TakeFocus = Mount.make("TakeFocus", {}, (input: HTMLInputElement) =>
	Effect.sync(() => {
		input.focus()

		return Component.noop
	}),
)

const EmailFormModel = Schema.Struct({ sending: Schema.Boolean, form: EmailValidation.State })

const EmailFormMessage = UiSchema.TaggedEnum({
	ChangedEmail: { value: Schema.String },
	LeftEmail: {},
	SubmittedForm: {},
	CompletedSend: { result: FormResult },
})

/** Sends what the stand-in was asked to send before the form loaded. */
const SubmitHandedOver = Command.make("SubmitHandedOver", {}, () =>
	Effect.succeed(EmailFormMessage.SubmittedForm()),
)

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
		props: Schema.Struct({
			/** What was typed before the form loaded. */
			email: Schema.optionalKey(Schema.String),
			/** Whether its stand-in had focus. */
			focused: Schema.optionalKey(Schema.Boolean),
			/** Whether its stand-in was sent. */
			submitted: Schema.optionalKey(Schema.Boolean),
		}),
		model: EmailFormModel,
		message: EmailFormMessage,
		restore: false,
	})
		.make({
			init: $ => {
				const { email, submitted } = $.props

				const first = $.set({
					sending: false,
					form: email === undefined ? emptyForm : EmailValidation.init({ email }),
				})

				return submitted === true ? first.run(SubmitHandedOver.make()) : first
			},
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
				const control = h.input.attrs(emailAttrs(id, Predicate.isTagged(email, "Invalid")))

				return view(h, {
					id,
					sending,
					error: Predicate.isTagged(email, "Invalid") ? email.errors[0] : undefined,
					control: (h.props.focused === true ? control.onMount(TakeFocus()) : control)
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
	SubscribeView(h, { id, control, sending, error, submit: EmailFormMessage.SubmittedForm() }),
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
