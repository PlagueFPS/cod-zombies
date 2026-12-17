import { ConfigProvider, Effect, Layer } from "effect"
import { FetchHttpClient, HttpRouter } from "effect/http"
import { RpcClient, RpcSerialization } from "effect/rpc"
import { Query, Renderer } from "effect/ui"
import { BrowserHost, Html } from "effect/ui/html"
import { afterAll, describe, expect, test } from "vite-plus/test"
import { FORMS_RPC_PATH } from "@/forms/rpc"
import { FormSubmission, SendForm } from "@/forms/send-form"
import { newsletterAcknowledgements } from "@/server/email"
import { FormRoutes } from "@/server/forms"

const SITE = "https://example.com"

const { handler, dispose } = HttpRouter.toWebHandler(
	Layer.provideMerge(
		FormRoutes,
		ConfigProvider.layer(ConfigProvider.fromUnknown({ E2E_MOCK_EMAIL: "success" })),
	),
	{ disableLogger: true },
)

afterAll(dispose)

const unreachable = {
	success: false,
	message: "We couldn't reach the site. Check your connection and try again.",
}

const fetchLayer = (fetch: (request: Request) => Promise<Response>) =>
	Layer.succeed(
		FetchHttpClient.Fetch,
		Object.assign(
			(input: RequestInfo | URL, init?: RequestInit) => fetch(new Request(input, init)),
			{ preconnect: () => undefined },
		),
	)

const browserSending = (headers: HeadersInit) =>
	fetchLayer(request => {
		for (const [name, value] of new Headers(headers)) request.headers.set(name, value)

		return handler(request)
	})

const send = (submission: FormSubmission, fetch: ReturnType<typeof fetchLayer>) =>
	Effect.gen(function* () {
		const sendForm = yield* SendForm

		return yield* sendForm({ submission })
	}).pipe(
		Effect.scoped,
		Effect.provide(
			SendForm.layerNoDeps.pipe(
				Layer.provide(RpcClient.layerProtocolHttp({ url: `${SITE}${FORMS_RPC_PATH}` })),
				Layer.provide([FetchHttpClient.layer, RpcSerialization.layerJson]),
				Layer.provide(fetch),
			),
		),
		Effect.provide([
			Query.layer(),
			Layer.mock(Renderer.Refs, {}),
			Layer.succeed(Html.Host, BrowserHost.htmlHost),
		]),
		Effect.runPromise,
	)

const subscribe = FormSubmission.Subscribe({ email: "reader@example.com" })

const sameOrigin = browserSending({ "sec-fetch-site": "same-origin" })

describe("forms sent from a page of this site", () => {
	test.each([
		["subscribe", subscribe],
		["unsubscribe", FormSubmission.Unsubscribe({ email: "reader@example.com" })],
	] as const)("%s gets the newsletter acknowledgement", async (action, submission) => {
		expect(await send(submission, sameOrigin)).toEqual(newsletterAcknowledgements[action])
	})

	test("a contact message is received", async () => {
		const contact = FormSubmission.Contact({
			name: "Reader",
			email: "reader@example.com",
			message: "Hello",
		})

		expect(await send(contact, sameOrigin)).toEqual({
			success: true,
			message: "Feedback received from reader@example.com.",
		})
	})

	test("an older browser is trusted on its Origin header", async () => {
		expect(await send(subscribe, browserSending({ origin: SITE }))).toEqual(
			newsletterAcknowledgements.subscribe,
		)
	})
})

describe("forms sent from anywhere else", () => {
	const subscribeRequest =
		'{"_tag":"Request","id":"0","tag":"subscribe","payload":{"email":"reader@example.com"},"headers":[]}'

	test.each([
		["another site", { "sec-fetch-site": "cross-site" }],
		["another site's Origin", { origin: "https://evil.example" }],
		["no sign of where it came from", {}],
	])("are refused when they show %s", async (_, headers) => {
		const response = await handler(
			new Request(`${SITE}${FORMS_RPC_PATH}`, {
				method: "POST",
				headers: { "content-type": "application/json", ...headers },
				body: subscribeRequest,
			}),
		)

		expect(response.status).toBe(403)
		expect(await response.text()).toBe("Forbidden")
	})

	test("leave the visitor a message instead of an error", async () => {
		expect(await send(subscribe, browserSending({ "sec-fetch-site": "cross-site" }))).toEqual(
			unreachable,
		)
	})
})

test("a request that never reaches the site leaves the visitor a message", async () => {
	const offline = fetchLayer(() => Promise.reject(new TypeError("Failed to fetch")))

	expect(await send(subscribe, offline)).toEqual(unreachable)
})
