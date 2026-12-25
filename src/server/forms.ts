import type { FormResult } from "@/forms/api"
import type { ContactFormSchema, TFeedbackForm } from "@/forms/schemas"
import { Config, Effect, Layer, Option, Predicate, Schedule } from "effect"
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http"
import { HttpApiBuilder } from "effect/http-api"
import { FormsApi } from "@/forms/api"
import { newsletterAcknowledgements, newsletterRequest, sendContactEmail } from "@/server/email"
import { requestOrigin } from "@/server/public-origin"
import { emailLayer } from "@/server/services/emails"
import { issueTrackerLayer, IssueTracker } from "@/server/services/issue-tracker"
import { newsletterTokensLayer } from "@/server/services/newsletter-tokens"

export const submitFeedback = Effect.fnUntraced(function* (input: TFeedbackForm) {
	const issueTracker = yield* IssueTracker
	yield* issueTracker.createIssue(input)

	return {
		success: true,
		message: "Thank you for submitting! Your submission has been received.",
	}
})

const failed = (message: string): FormResult => ({ success: false, message })

/** Playwright sets this, so a test never sends a real email. */
const mocksEmail = Config.String("E2E_MOCK_EMAIL").pipe(
	Config.option,
	Config.map(Option.contains("success")),
	Effect.orDie,
)

const feedback = (data: TFeedbackForm): Effect.Effect<FormResult> =>
	submitFeedback(data).pipe(
		Effect.retry({
			while: Predicate.isTagged("CreateIssueError"),
			times: 3,
			schedule: Schedule.fixed("200 millis"),
		}),
		Effect.timeout("10 seconds"),
		// The keys are read per request, so a missing one fails this form and not the whole site.
		// oxlint-disable-next-line effecttsgo/strict-effect-provide
		Effect.provide(issueTrackerLayer),
		Effect.tapCause(cause => Effect.logError(cause)),
		Effect.catchTag("TimeoutError", () =>
			Effect.succeed(failed("Feedback submission took too long to execute. Please try again.")),
		),
		Effect.catchCause(() =>
			Effect.succeed(failed("We were unable to collect your feedback! Please try again.")),
		),
	)

const contact = Effect.fnUntraced(function* (
	data: typeof ContactFormSchema.Type,
): Effect.fn.Return<FormResult> {
	if (yield* mocksEmail) return { success: true, message: `Feedback received from ${data.email}.` }

	return yield* sendContactEmail(data).pipe(
		Effect.retry({
			while: Predicate.isTagged("ResendError"),
			times: 3,
			schedule: Schedule.fixed("200 millis"),
		}),
		Effect.timeout("10 seconds"),
		// oxlint-disable-next-line effecttsgo/strict-effect-provide -- Read per request, as above.
		Effect.provide(emailLayer),
		Effect.tapCause(cause => Effect.logError(cause)),
		Effect.catchTag("TimeoutError", () =>
			Effect.succeed(failed("Contact form submission took too long to execute. Please try again.")),
		),
		Effect.catchCause(() =>
			Effect.succeed(
				failed(
					"Contact form submission failed due to a technical issue on our end. Please try again.",
				),
			),
		),
	)
})

/**
 * Asks for a confirmation email. The answer is the same whether or not one was sent, so nobody can
 * use the form to learn who subscribes.
 */
export const newsletter = Effect.fnUntraced(function* (
	action: "subscribe" | "unsubscribe",
	email: string,
	serverUrl: string,
): Effect.fn.Return<FormResult> {
	if (yield* mocksEmail) return newsletterAcknowledgements[action]

	return yield* newsletterRequest(action, email, serverUrl).pipe(
		// oxlint-disable-next-line effecttsgo/strict-effect-provide -- Read per request, as above.
		Effect.provide(Layer.merge(emailLayer, newsletterTokensLayer)),
		Effect.catchCause(cause => Effect.logError("Newsletter request failed", cause)),
		Effect.as(newsletterAcknowledgements[action]),
	)
})

const FormsHandlers = HttpApiBuilder.group(FormsApi, "forms", handlers =>
	handlers.handleAll({
		feedback: ({ payload }) => feedback(payload),
		contact: ({ payload }) => contact(payload),
		subscribe: ({ payload, request }) =>
			newsletter("subscribe", payload.email, requestOrigin(request)),
		unsubscribe: ({ payload, request }) =>
			newsletter("unsubscribe", payload.email, requestOrigin(request)),
	}),
)

/**
 * Whether a request came from a page of this site. Browsers send `Sec-Fetch-Site`, the older ones
 * `Origin` or at least `Referer`, and a page can't change any of them. Without all three it's refused.
 */
const isFromThisSite = ({ headers, originalUrl }: HttpServerRequest.HttpServerRequest) => {
	const fetchSite = headers["sec-fetch-site"]

	if (Predicate.isNotUndefined(fetchSite)) return fetchSite === "same-origin"

	const sender = headers["origin"] ?? headers["referer"] ?? ""

	return URL.parse(sender)?.origin === new URL(originalUrl).origin
}

const refuseOtherSites = HttpRouter.middleware(app =>
	Effect.gen(function* () {
		const request = yield* HttpServerRequest.HttpServerRequest

		return isFromThisSite(request)
			? yield* app
			: HttpServerResponse.text("Forbidden", { status: 403 })
	}),
).layer

/** The endpoints behind the site's forms, for pages of this site only. */
export const FormRoutes = HttpApiBuilder.layer(FormsApi).pipe(
	Layer.provide(FormsHandlers),
	Layer.provide(refuseOtherSites),
)
