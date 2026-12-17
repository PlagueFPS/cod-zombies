import { Effect, Layer } from "effect"
import { describe, expect, test, vi } from "vite-plus/test"
import { submitFeedback } from "@/server/forms"
import { IssueTracker } from "@/server/services/issue-tracker"
import { expectExitSuccess } from "@/tests/helpers"

describe("submitFeedback", () => {
	test("files the feedback as an issue", async () => {
		const createIssue = vi.fn<IssueTracker["Service"]["createIssue"]>(() => Effect.succeed(true))

		const input = {
			title: "Typo on the Terminus map",
			feedback: "The Pack-a-Punch marker is labeled incorrectly.",
			email: "reader@example.com",
		}

		const exit = await submitFeedback(input).pipe(
			Effect.provide(Layer.mock(IssueTracker, { createIssue })),
			Effect.runPromiseExit,
		)

		expect(expectExitSuccess(exit).success).toBe(true)
		expect(createIssue).toHaveBeenCalledExactlyOnceWith(input)
	})
})
