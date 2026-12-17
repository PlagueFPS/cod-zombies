import { layer } from "@effect/vitest"
import { Effect, Schema } from "effect"
import { Html, HtmlHead } from "effect/ui/html"
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing"
import { Locator, TestHost } from "effect/ui/testing"
import { expect } from "vite-plus/test"
import { YouTubeEmbed } from "@/guides/youtube-embed"

layer(TestHost.layer(), { buildPerTest: true })("YouTubeEmbed", it => {
	it.effect("renders nothing for an empty video id", () =>
		Effect.gen(function* () {
			const play = yield* HtmlPlay.make(YouTubeEmbed, { id: "" })

			yield* play.expect(Locator.tag("button")).toHaveCount(0)
			yield* play.expect(Locator.tag("iframe")).toHaveCount(0)
			expect(play.root.head<HtmlHead.HtmlHead>().links).toEqual([])
		}),
	)

	it.effect("warms YouTube and Google connections on focus and deduplicates across siblings", () =>
		Effect.gen(function* () {
			const Pair = Html.component({
				name: "VideoPair",
				model: Schema.Null,
				message: Schema.Never,
			}).make({
				init: () => null,
				update: $ => $.model,
				view: h =>
					h.div.children(
						YouTubeEmbed(h, { key: "a", props: { id: "2uWcP083T0g", title: "Solo Guide" } }),
						YouTubeEmbed(h, { key: "b", props: { id: "ccHTv2uJ9pQ", title: "Co-op Guide" } }),
					),
			})

			const play = yield* HtmlPlay.make(Pair, {})

			expect(play.root.head<HtmlHead.HtmlHead>().links).toEqual([])

			yield* play.focus(HtmlLocator.role("button", { name: "Play Solo Guide" }))
			yield* play.focus(HtmlLocator.role("button", { name: "Play Co-op Guide" }))

			expect(play.root.head<HtmlHead.HtmlHead>().links).toEqual([
				HtmlHead.link({ rel: "preconnect", href: "https://www.youtube-nocookie.com" }),
				HtmlHead.link({ rel: "preconnect", href: "https://www.google.com" }),
			])
		}),
	)

	it.effect(
		"mounts a privacy-enhanced iframe with start offset, referrerpolicy, and focus on click",
		() =>
			Effect.gen(function* () {
				const play = yield* HtmlPlay.make(YouTubeEmbed, {
					id: "aLL3jmoiKhE",
					title: "Solo Guide by Joltz",
					start: 20,
				})

				const playButton = HtmlLocator.role("button", { name: "Play Solo Guide by Joltz" })

				yield* play.click(playButton)

				const iframe = Locator.tag("iframe")

				yield* play
					.expect(iframe)
					.toHaveAttribute(
						"src",
						"https://www.youtube-nocookie.com/embed/aLL3jmoiKhE?autoplay=1&start=20",
					)
				yield* play.expect(iframe).toHaveAttribute("title", "Solo Guide by Joltz")
				yield* play
					.expect(iframe)
					.toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin")
				yield* play
					.expect(iframe)
					.toHaveAttribute(
						"allow",
						"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
					)
				yield* play.expect(iframe).toBeFocused()
			}),
	)
})
