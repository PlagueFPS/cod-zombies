import { Effect, Layer } from "effect"
import { describe, expect, test, vi } from "vite-plus/test"
import { sendContactEmail } from "@/server/email"
import { Email } from "@/server/services/emails"
import { expectExitSuccess } from "@/tests/helpers"

describe("sendContactEmail", () => {
	test("emails the message to the site, with replies going to its sender", async () => {
		const send = vi.fn<Email["Service"]["sendEmail"]>(() => Effect.succeed({ id: "123" }))

		const exit = await sendContactEmail({
			name: "John Doe",
			email: "john.doe@example.com",
			message: "Hello, world! ",
		}).pipe(Effect.provide(Layer.mock(Email, { sendEmail: send })), Effect.runPromiseExit)

		expect(expectExitSuccess(exit).success).toBe(true)
		expect(send).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({
				to: "contact@codzombiesguides.com",
				replyTo: "john.doe@example.com",
				text: "Hello, world! ",
			}),
		)
	})
})
