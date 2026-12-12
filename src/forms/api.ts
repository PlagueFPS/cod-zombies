import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api"
import {
	ContactFormSchema,
	FeedbackFormSchema,
	NewsletterFormSchema,
} from "@/utils/validation-schemas"

/** What the visitor reads in a toast after sending a form. */
export const FormResult = Schema.Struct({ success: Schema.Boolean, message: Schema.String })

export type FormResult = typeof FormResult.Type

class FormsApiGroup extends HttpApiGroup.make("forms", { topLevel: true })
	.add(
		HttpApiEndpoint.post("feedback", "/feedback", {
			payload: FeedbackFormSchema,
			success: FormResult,
		}),
		HttpApiEndpoint.post("contact", "/contact", {
			payload: ContactFormSchema,
			success: FormResult,
		}),
		HttpApiEndpoint.post("subscribe", "/subscribe", {
			payload: NewsletterFormSchema,
			success: FormResult,
		}),
		HttpApiEndpoint.post("unsubscribe", "/unsubscribe", {
			payload: NewsletterFormSchema,
			success: FormResult,
		}),
	)
	.prefix("/api/forms") {}

export class FormsApi extends HttpApi.make("forms").add(FormsApiGroup) {}
