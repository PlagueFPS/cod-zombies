import type { Html as HtmlTypes } from "effect/ui/html"
import { cn } from "cn"
import { Schema } from "effect"
import { Component, UiSchema, View } from "effect/ui"
import { Html, HtmlCommand, HtmlHead } from "effect/ui/html"

const PLAYER = "https://www.youtube-nocookie.com"

const GOOGLE = "https://www.google.com"

const Player = Html.ref("Player", "iframe")

const Message = UiSchema.TaggedEnum({ PointedAt: {}, PressedPlay: {} })

const PlayButton = <M>(h: HtmlTypes.H<M>) =>
	h.svg
		.class(
			cn(
				"absolute top-1/2 left-1/2 h-12 w-17 -translate-1/2 opacity-80 grayscale transition-[filter,opacity] duration-100 group-hover/video:opacity-100 group-hover/video:grayscale-0 group-focus-visible/video:opacity-100 group-focus-visible/video:grayscale-0 motion-reduce:transition-none",
			),
		)
		.attrs({ viewBox: "0 0 68 48", "aria-hidden": "true" })
		.children(
			h.path.attrs({
				fill: "#f00",
				d: "M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z",
			}),
			h.path.attrs({ fill: "#fff", d: "M45 24 27 14v20" }),
		)

/** A video's thumbnail, which turns into YouTube's player when pressed. Nothing of YouTube's runs before that. */
export const YouTubeEmbed = Html.component({
	name: "YouTubeEmbed",
	props: Schema.Struct({
		id: Schema.String,
		title: Schema.optional(Schema.String),
		start: Schema.optional(Schema.Finite),
	}),
	model: Schema.Literals(["idle", "near", "playing"]),
	message: Message,
	restore: false,
}).make({
	init: () => "idle",
	update: {
		// Pointer hover or keyboard focus over the video warms connections before Play is pressed.
		PointedAt: $ => ($.model === "idle" ? "near" : $.model),
		PressedPlay: $ => $.set("playing").run(HtmlCommand.focus(Player, () => Component.noop)),
	},
	head: ({ model }) =>
		model === "idle"
			? []
			: [
					HtmlHead.link({ rel: "preconnect", href: PLAYER }),
					HtmlHead.link({ rel: "preconnect", href: GOOGLE }),
				],
	view: (h, stage) => {
		if (h.props.id === "") return View.text("")

		const id = encodeURIComponent(h.props.id)
		const label = h.props.title ?? "Video Guide"

		const start =
			h.props.start !== undefined && h.props.start > 0 ? `&start=${Math.floor(h.props.start)}` : ""

		return h.div
			.class(
				cn("not-typeset relative aspect-video overflow-hidden rounded-lg bg-black contain-content"),
			)
			.on("pointerenter", Message.PointedAt())
			.children(
				stage === "playing"
					? h.iframe
							.ref(Player)
							.class(cn("absolute inset-0 size-full"))
							.attrs({
								src: `${PLAYER}/embed/${id}?autoplay=1${start}`,
								title: label,
								allow:
									"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
								referrerpolicy: "strict-origin-when-cross-origin",
								allowfullscreen: "",
							})
					: h.button
							.class(
								cn(
									"group/video absolute inset-0 size-full cursor-pointer rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset",
								),
							)
							.attrs({ type: "button", "aria-label": `Play ${label}` })
							.on("focus", Message.PointedAt())
							.on("click", Message.PressedPlay())
							.children(
								h.img.class(cn("absolute inset-0 size-full object-cover")).attrs({
									loading: "lazy",
									decoding: "async",
									src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
									alt: "",
								}),
								PlayButton(h),
							),
			)
	},
})
