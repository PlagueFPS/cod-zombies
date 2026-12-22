import { describe, it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing"
import { ToastProvider } from "effect/ui/kit"
import { expect } from "vite-plus/test"
import { ContactDialog } from "@/forms/contact-form"
import { FeedbackDialog } from "@/forms/feedback-form"
import { FormDialogEvents } from "@/forms/form-dialog"
import { formToast } from "@/forms/form-toast"
import { FormSubmission, SendForm } from "@/forms/send-form"

const field = (name: string) => HtmlLocator.role("textbox", { name })

const button = (name: string) => HtmlLocator.role("button", { name })

const props = { open: true, id: "dialog" }

const sent = { success: true, message: "Thanks!" }

const failed = { success: false, message: "We couldn't reach the site." }

const contactTitles = {
	sent: "Contact form submitted!",
	failed: "Failed to submit contact form!",
}

const contact = { name: "Reader", email: "reader@example.com", message: "Hello" }

const fillContact = Effect.gen(function* () {
	const scene = yield* HtmlScene.make(ContactDialog, props)

	return scene
		.type(field("Name"), contact.name)
		.type(field("Email"), contact.email)
		.type(field("Message"), contact.message)
})

describe("contact dialog", () => {
	it.effect("points out every missing field instead of sending", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(ContactDialog, props)
			scene.submit(field("Message")).expectNone()

			for (const name of ["Name", "Email", "Message"])
				scene.expect(field(name)).toHaveAttribute("aria-invalid", "true")
		}),
	)

	it.effect("sends from the keyboard while typing, then closes", () =>
		Effect.gen(function* () {
			const scene = yield* fillContact
			scene.fireDocument("keydown", { key: "Enter", ctrl: true, modal: true, editable: true })
			scene.expectExact(SendForm.make({ submission: FormSubmission.Contact(contact) }))

			scene
				.resolve(SendForm, sent)
				.sent(ToastProvider, formToast("ContactForm", sent, contactTitles))
				.emitted(FormDialogEvents.RequestedClose())
		}),
	)

	it.effect("stays open with what was typed when sending fails", () =>
		Effect.gen(function* () {
			const scene = yield* fillContact
			scene.submit(field("Message"))
			scene
				.resolve(SendForm, failed)
				.sent(ToastProvider, formToast("ContactForm", failed, contactTitles))
			expect(scene.current.emitted).toEqual([])
			scene.expect(field("Message")).toHaveValue(contact.message)
		}),
	)

	it.effect("cancels, and is empty the next time it opens", () =>
		Effect.gen(function* () {
			const scene = yield* fillContact
			scene.click(button("Cancel")).emitted(FormDialogEvents.RequestedClose())
			scene.props({ ...props, open: false }).props(props)
			scene.expect(field("Name")).toHaveValue("")
			scene.expect(field("Message")).toHaveValue("")
		}),
	)
})

describe("feedback dialog", () => {
	it.effect("needs a message but no email", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(FeedbackDialog, props)
			scene.submit(field("Message")).expectNone()
			scene.expect(field("Message")).toHaveAttribute("aria-invalid", "true")
			scene.expect(field("Email (optional)")).toHaveAttribute("aria-invalid", "false")

			scene.type(field("Message"), "More maps").submit(field("Message"))
			scene.expectExact(
				SendForm.make({
					submission: FormSubmission.Feedback({
						title: "Feedback Form Submission",
						email: "",
						feedback: "More maps",
					}),
				}),
			)
			scene
				.resolve(SendForm, sent)
				.sent(
					ToastProvider,
					formToast("FeedbackForm", sent, {
						sent: "Feedback submitted successfully!",
						failed: "Failed to submit feedback!",
					}),
				)
				.emitted(FormDialogEvents.RequestedClose())
		}),
	)
})
