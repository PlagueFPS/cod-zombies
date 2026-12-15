import type { makeFormDialog } from "@/forms/form-dialog"
import type { Drawn } from "@/types/view"
import type { Scope } from "effect"
import { cn } from "cn"
import { Effect, Schema, String as Str } from "effect"
import { Command, Component, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { Mail, MessageCircleHeart } from "lucide"
import { Icon } from "@/components/icon"
import { Shortcut } from "@/components/shortcut"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog-trigger"
import { Tooltip } from "@/components/ui/tooltip"
import { emailAttrs, SubscribeView } from "@/forms/subscribe-view"

// The forms load on the first touch of their buttons or field, not with the page. The buttons and the
// field are drawn here, the same as the forms draw them, so nothing moves when the forms arrive.

type FormButton<M> = Html.Element<M, Scope.Scope, any, any, "button">

const FormTriggerMessage = UiSchema.TaggedEnum({
	Toggled: { open: Schema.Boolean },
	/** The pointer or focus reached the button, so the form is likely needed next. */
	Approached: {},
})

/** A button that opens a form in a dialog. The dialog joins the page on the first open and stays. */
const makeFormTrigger = (options: {
	readonly name: string
	readonly hotkey: string
	readonly dialog: () => Promise<ReturnType<typeof makeFormDialog>>
	/** The button on the page, given the class its place asks for. */
	readonly trigger: <M>(
		h: Html.H<M>,
		button: {
			readonly class: string | undefined
			/** Makes the button open the dialog. */
			readonly opens: (button: FormButton<M>) => FormButton<M>
		},
	) => Drawn<M>
}) => {
	const Dialog = Component.lazy(`${options.name}Dialog`, options.dialog)

	// A failed load is left for the first open, which tries again.
	const Preload = Command.make(`Preload${options.name}`, {}, () =>
		Effect.tryPromise(() => Dialog.preload()).pipe(Effect.ignore),
	)

	return Html.component({
		name: options.name,
		props: Schema.Struct({ class: Schema.optional(Schema.String) }),
		model: Schema.Struct({ open: Schema.Boolean, opened: Schema.Boolean }),
		message: FormTriggerMessage,
		restore: false,
	}).make({
		init: () => ({ open: false, opened: false }),
		update: {
			Toggled: ($, { open }) => $.evolve({ open, opened: $.model.opened || open }),
			Approached: $ => $.run(Preload.make().pipe(Command.asNoop)),
		},
		subscriptions: ({ model }) => [
			HtmlSubscription.shortcuts([
				{
					key: Str.toLowerCase(options.hotkey),
					message: FormTriggerMessage.Toggled({ open: !model.open }),
					whileModal: model.open,
				},
			]),
		],
		view: (h, { open, opened }) => {
			const popupId = h.id("dialog")

			return h.div
				.class("flex items-center justify-center")
				.on("pointerenter", FormTriggerMessage.Approached())
				.on("focusin", FormTriggerMessage.Approached())
				.children(
					options.trigger(h, {
						class: h.props.class,
						opens: element =>
							DialogTrigger(element, {
								open,
								popupId,
								onPress: FormTriggerMessage.Toggled({ open: true }),
							}),
					}),
					opened &&
						Dialog(h, {
							props: { open, id: popupId },
							onEmit: { RequestedClose: () => FormTriggerMessage.Toggled({ open: false }) },
						}),
				)
		},
	})
}

export const FeedbackForm = makeFormTrigger({
	name: "FeedbackForm",
	hotkey: "F",
	dialog: () => import("../forms/feedback-form").then(module => module.FeedbackDialog),
	trigger: (h, { class: className, opens }) =>
		opens(
			Button(h, {
				variant: "outline",
				size: "sm",
				class: cn("flex gap-2 rounded-sm text-muted-foreground", className),
			}),
		).children(
			Icon(h, MessageCircleHeart, "size-5"),
			"Feedback",
			Shortcut(h, { keys: "F", class: "hidden lg:inline-flex" }),
		),
})

export const ContactForm = makeFormTrigger({
	name: "ContactForm",
	hotkey: "C",
	dialog: () => import("../forms/contact-form").then(module => module.ContactDialog),
	trigger: (h, { class: className, opens }) =>
		Tooltip(h, {
			key: "trigger",
			trigger: opens(
				Button(h, {
					variant: "outline",
					size: "sm",
					class: cn("flex gap-2 rounded-sm text-muted-foreground", className),
				}),
			).children(Icon(h, Mail, "size-5"), "Contact Us"),
			content: TooltipShortcut(h, { keys: "C" }),
		}),
})

const LoadedSubscribeForm = Component.lazy("LoadedSubscribeForm", () =>
	import("../forms/newsletter-forms").then(module => module.SubscribeForm),
)

const SubscribeMessage = UiSchema.TaggedEnum({
	/** The pointer or focus reached the form, so it is likely needed next. */
	Approached: {},
	Loaded: {},
	FailedLoad: {},
	ChangedEmail: { value: Schema.String },
	FocusedEmail: {},
	BlurredEmail: {},
	SubmittedEmail: {},
})

const LoadSubscribeForm = Command.make("LoadSubscribeForm", {}, () =>
	Effect.tryPromise(() => LoadedSubscribeForm.preload()).pipe(
		Effect.match({
			onFailure: () => SubscribeMessage.FailedLoad(),
			onSuccess: () => SubscribeMessage.Loaded(),
		}),
	),
)

/**
 * The newsletter sign-up in the footer. A stand-in takes the email until the form loads, then hands it
 * over with focus, so typing goes on where it was.
 */
export const SubscribeForm = Html.component({
	name: "SubscribeForm",
	model: Schema.Struct({
		email: Schema.String,
		focused: Schema.Boolean,
		submitted: Schema.Boolean,
		loaded: Schema.Boolean,
	}),
	message: SubscribeMessage,
	restore: false,
}).make({
	init: () => ({ email: "", focused: false, submitted: false, loaded: false }),
	update: {
		Approached: $ => ($.model.loaded ? $.model : $.run(LoadSubscribeForm.make())),
		Loaded: $ => $.evolve({ loaded: true }),
		FailedLoad: $ => $.model,
		ChangedEmail: ($, { value }) => $.evolve({ email: value }),
		FocusedEmail: $ => $.evolve({ focused: true }).run(LoadSubscribeForm.make()),
		// The stand-in blurs as the form replaces it, which says nothing of where focus goes.
		BlurredEmail: $ => ($.model.loaded ? $.model : $.evolve({ focused: false })),
		SubmittedEmail: $ => $.evolve({ submitted: true }).run(LoadSubscribeForm.make()),
	},
	view: (h, { email, focused, submitted, loaded }) => {
		if (loaded) return LoadedSubscribeForm(h, { props: { email, focused, submitted } })
		const id = h.id("email")

		return SubscribeView(h, {
			id,
			sending: false,
			error: undefined,
			submit: SubscribeMessage.SubmittedEmail(),
			control: h.input
				.attrs(emailAttrs(id, false))
				.value(email)
				.on("input", ({ value }) => SubscribeMessage.ChangedEmail({ value }))
				.on("focus", SubscribeMessage.FocusedEmail())
				.on("blur", SubscribeMessage.BlurredEmail())
				.on("keydown", ({ key, ctrl, meta }) =>
					key === "Enter" && (ctrl || meta) ? SubscribeMessage.SubmittedEmail() : undefined,
				),
		}).on("pointerenter", SubscribeMessage.Approached())
	},
})
