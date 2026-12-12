import { expect, it } from "@effect/vitest"
import { Array as Arr, Effect, String as Str } from "effect"
import { HtmlServer } from "effect/ui/html"
import { guideBody } from "@/guides/guide-body"
import { corpus } from "@/tests/guides/corpus"

// Two tables or images that share an identity also share their state, and a development build refuses
// to draw the guide. The server then sends nothing of it but the renderer's comments.
it.effect("draws every guide", () =>
	Effect.gen(function* () {
		const empty = yield* Effect.forEach(
			corpus,
			({ name, guide }) =>
				Effect.map(HtmlServer.renderToHtml(guideBody(guide), {}), ({ html }) =>
					Str.replaceAll(/<!--.*?-->/g, "")(html) === "" ? [name] : [],
				),
			{ concurrency: 1 },
		)

		expect(Arr.flatten(empty)).toEqual([])
	}),
)
