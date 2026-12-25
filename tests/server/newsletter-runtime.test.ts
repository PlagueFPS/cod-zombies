import { ConfigProvider, Effect } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { newsletterAcknowledgements } from "@/server/email"
import { newsletter } from "@/server/forms"

describe("newsletter requests without working keys", () => {
	test.each(["subscribe", "unsubscribe"] as const)(
		"%s still gives the generic public acknowledgement",
		async action => {
			const config = ConfigProvider.layer(
				ConfigProvider.fromUnknown({ NEWSLETTER_TOKEN_SECRET: "invalid" }),
			)

			const result = await newsletter(action, "reader@example.com", "https://example.com").pipe(
				Effect.provide(config),
				Effect.runPromise,
			)

			expect(result).toEqual(newsletterAcknowledgements[action])
		},
	)
})
