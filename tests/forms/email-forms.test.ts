import { describe, it } from "@effect/vitest"
import { Effect } from "effect"
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing"
import { ToastProvider } from "effect/ui/kit"
import { Story } from "effect/ui/testing"
import { expect } from "vite-plus/test"
import { formToast } from "@/forms/form-toast"
import { EmailFormMessage, SubscribeForm, UnsubscribeForm } from "@/forms/newsletter-forms"
import { FormSubmission, SendForm } from "@/forms/send-form"

const email = HtmlLocator.role("textbox", { name: /^email address$/i })

const submit = HtmlLocator.role("button")

const sent = { success: true, message: "Check your inbox." }

const failed = { success: false, message: "We couldn't reach the site." }

describe.each([
	{ name: "Subscribe", form: SubscribeForm, failedTitle: "Failed to subscribe to newsletter" },
	{ name: "Unsubscribe", form: UnsubscribeForm, failedTitle: "Failed to send confirmation email!" },
] as const)("$name form", ({ name, form, failedTitle }) => {
	const titles = { sent: "We've received your request", failed: failedTitle }

	const sendTo = (address: string) =>
		SendForm.make({ submission: FormSubmission[name]({ email: address }) })

	it.effect("asks for a valid email instead of sending", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(form, {})
			scene.expect(email).toHaveAttribute("aria-invalid", "false")
			scene.type(email, "nope").submit(email).expectNone()
			scene.expect(email).toHaveAttribute("aria-invalid", "true")
			scene.expect(HtmlLocator.role("alert")).toHaveText("Please enter a valid email address.")
		}),
	)

	it.effect("sends once, however often it is submitted", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(form, {})
			scene.type(email, "reader@example.com").submit(email)
			scene.expectExact(sendTo("reader@example.com"))
			scene.expect(submit).toBeDisabled()

			scene.keepPending(SendForm).submit(email)
			scene.expectExact(sendTo("reader@example.com"))

			scene.resolve(SendForm, sent).sent(ToastProvider, formToast(name, sent, titles))
			scene.expect(email).toHaveValue("")
			scene.expect(submit).toBeDisabled(false)
		}),
	)

	it.effect("says why sending failed and can send again", () =>
		Effect.gen(function* () {
			const scene = yield* HtmlScene.make(form, {})
			scene.type(email, "reader@example.com").submit(email)
			scene.resolve(SendForm, failed).sent(ToastProvider, formToast(name, failed, titles))
			// Only the newsletter keeps the email.
			scene.expect(email).toHaveValue(name === "Subscribe" ? "reader@example.com" : "")

			scene.type(email, "reader@example.com").submit(email)
			scene.expectExact(sendTo("reader@example.com"))
			scene.resolve(SendForm, sent).sent(ToastProvider, formToast(name, sent, titles))
		}),
	)

	it("never has two sends in flight, in any order of events", () => {
		const { closed } = Story.explore(
			form,
			{},
			{
				messages: [
					EmailFormMessage.ChangedEmail({ value: "reader@example.com" }),
					EmailFormMessage.ChangedEmail({ value: "nope" }),
					EmailFormMessage.LeftEmail(),
					EmailFormMessage.SubmittedForm(),
				],
				commands: [[SendForm, { success: () => [sent, failed] }]],
				invariant: ({ model, pending }) => {
					expect(pending.length).toBe(model.sending ? 1 : 0)
				},
				depth: 8,
			},
		)

		// Every reachable state was visited, so the depth hides nothing.
		expect(closed).toBe(true)
	})
})
