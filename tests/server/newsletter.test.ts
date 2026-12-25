import { it } from "@effect/vitest"
import { Effect, Fiber, Layer, Option } from "effect"
import { TestClock } from "effect/testing"
import { describe, expect, test, vi } from "vite-plus/test"
import { newsletterAcknowledgements, newsletterRequest } from "@/server/email"
import { ResendError, Email } from "@/server/services/emails"
import { NewsletterTokens } from "@/server/services/newsletter-tokens"

describe("newsletter eligibility", () => {
	for (const action of ["subscribe", "unsubscribe"] as const) {
		const acknowledgement = newsletterAcknowledgements[action]

		test.each([true, false])(
			`${action} acknowledges membership %s and dispatches only when eligible`,
			async exists => {
				const send = vi.fn<Email["Service"]["sendEmail"]>(() => Effect.succeed({ id: "email-id" }))

				const layer = Layer.merge(
					Layer.mock(Email, {
						getContact: () =>
							Effect.succeed(
								exists
									? Option.some({
											id: "contact-id",
											email: "reader@example.com",
											first_name: "",
											last_name: "",
											created_at: "",
											unsubscribed: false,
											object: "contact",
											properties: {},
										})
									: Option.none(),
							),
						sendEmail: send,
					}),
					Layer.mock(NewsletterTokens, {
						issueSubscribe: () => Effect.succeed("subscribe-token"),
						issueUnsubscribe: () => Effect.succeed("unsubscribe-token"),
					}),
				)

				const request = (email: string, origin: string) => newsletterRequest(action, email, origin)
				expect(
					await Effect.runPromise(
						request("reader@example.com", "https://example.com").pipe(Effect.provide(layer)),
					),
				).toEqual(acknowledgement)
				expect(send).toHaveBeenCalledTimes(
					action === "subscribe" ? Number(!exists) : Number(exists),
				)
			},
		)
	}
})

describe("newsletter failure acknowledgement", () => {
	for (const action of ["subscribe", "unsubscribe"] as const) {
		const acknowledgement = newsletterAcknowledgements[action]

		for (const failure of ["lookup", "send", "timeout"] as const) {
			it.effect(`${action} returns generic success after ${failure} failure`, () =>
				Effect.gen(function* () {
					let attempts = 0

					const fail = () =>
						Effect.suspend(() => {
							attempts++

							return Effect.fail(
								ResendError.make({ message: "private provider detail", cause: "private cause" }),
							)
						})

					const layer = Layer.merge(
						Layer.mock(Email, {
							getContact: () => {
								if (failure === "lookup") return fail()

								if (failure === "timeout") return Effect.never

								return Effect.succeed(
									action === "subscribe"
										? Option.none()
										: Option.some({
												id: "id",
												email: "reader@example.com",
												first_name: "",
												last_name: "",
												created_at: "",
												unsubscribed: false,
												object: "contact",
												properties: {},
											}),
								)
							},
							sendEmail: fail,
						}),
						Layer.mock(NewsletterTokens, {
							issueSubscribe: () => Effect.succeed("token"),
							issueUnsubscribe: () => Effect.succeed("token"),
						}),
					)

					const request = yield* newsletterRequest(
						action,
						"reader@example.com",
						"https://example.com",
					).pipe(Effect.provide(layer), Effect.forkChild)

					// Past the retries and up to the timeout, without the wait.
					yield* TestClock.adjust("10 seconds")

					const result = yield* Fiber.join(request)

					expect(result).toEqual(acknowledgement)
					expect(attempts).toBe(failure === "timeout" ? 0 : 4)
				}),
			)
		}
	}
})
