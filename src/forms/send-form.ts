import { BrowserHttpClient } from "@effect/platform-browser"
import { Effect, Layer } from "effect"
import { HttpApiClient } from "effect/http-api"
import { Command, UiSchema } from "effect/ui"
import { FormResult, FormsApi } from "@/forms/api"
import { ContactFormSchema, FeedbackFormSchema, NewsletterFormSchema } from "@/forms/schemas"

export const FormSubmission = UiSchema.TaggedEnum({
	Feedback: FeedbackFormSchema.fields,
	Contact: ContactFormSchema.fields,
	Subscribe: NewsletterFormSchema.fields,
	Unsubscribe: NewsletterFormSchema.fields,
})

export type FormSubmission = typeof FormSubmission.Type

/** Sends a form to the Worker. A request that can't get through is a failed result too, so a form has one thing to show. */
export class SendForm extends Command.Service<SendForm>()("forms/SendForm", {
	args: { submission: FormSubmission },
	success: FormResult,
}) {
	static readonly layer = this.toLayer(
		Effect.gen(function* () {
			const api = yield* HttpApiClient.make(FormsApi)

			return ({ submission }) =>
				FormSubmission.match(submission, {
					Feedback: ({ _tag, ...payload }) => api.feedback({ payload }).pipe(Effect.orDie),
					Contact: ({ _tag, ...payload }) => api.contact({ payload }).pipe(Effect.orDie),
					Subscribe: ({ _tag, ...payload }) => api.subscribe({ payload }).pipe(Effect.orDie),
					Unsubscribe: ({ _tag, ...payload }) => api.unsubscribe({ payload }).pipe(Effect.orDie),
				}).pipe(
					Effect.catchDefect(() =>
						Effect.succeed({
							success: false,
							message: "We couldn't reach the site. Check your connection and try again.",
						}),
					),
				)
		}),
	).pipe(Layer.provide(BrowserHttpClient.layerFetch))
}
