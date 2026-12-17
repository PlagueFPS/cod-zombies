import { BrowserHttpClient } from "@effect/platform-browser"
import { Effect, Layer } from "effect"
import { RpcClient, RpcSerialization } from "effect/rpc"
import { Command, UiSchema } from "effect/ui"
import { FORMS_RPC_PATH, FormResult, FormsRpcs } from "@/forms/rpc"
import { ContactFormSchema, FeedbackFormSchema, NewsletterFormSchema } from "@/forms/schemas"

export const FormSubmission = UiSchema.TaggedEnum({
	Feedback: FeedbackFormSchema.fields,
	Contact: ContactFormSchema.fields,
	Subscribe: NewsletterFormSchema.fields,
	Unsubscribe: NewsletterFormSchema.fields,
})

export type FormSubmission = typeof FormSubmission.Type

const unreachable: FormResult = {
	success: false,
	message: "We couldn't reach the site. Check your connection and try again.",
}

/** Sends a form to the Worker. A request that can't get through is a failed result too, so a form has one thing to show. */
export class SendForm extends Command.Service<SendForm>()("forms/SendForm", {
	args: { submission: FormSubmission },
	success: FormResult,
}) {
	static readonly layerNoDeps = this.toLayer(
		Effect.gen(function* () {
			const client = yield* RpcClient.make(FormsRpcs)

			return ({ submission }) =>
				FormSubmission.match(submission, {
					Feedback: ({ _tag, ...payload }) => client.feedback(payload),
					Contact: ({ _tag, ...payload }) => client.contact(payload),
					Subscribe: ({ _tag, ...payload }) => client.subscribe(payload),
					Unsubscribe: ({ _tag, ...payload }) => client.unsubscribe(payload),
				}).pipe(
					Effect.catchTag("RpcClientError", () => Effect.succeed(unreachable)),
					Effect.catchDefect(() => Effect.succeed(unreachable)),
				)
		}),
	)

	static readonly layer = this.layerNoDeps.pipe(
		Layer.provide(RpcClient.layerProtocolHttp({ url: FORMS_RPC_PATH })),
		Layer.provide([BrowserHttpClient.layerFetch, RpcSerialization.layerJson]),
	)
}
