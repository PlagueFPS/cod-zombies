import { Array as Arr, Effect, Option, Predicate, Schema, String as Str } from "effect"
import { Head, Mount, UiSchema, View } from "effect/ui"
import { Html, HtmlHead, Markdown } from "effect/ui/html"
import { Dialog, DialogTrigger, Popover, PopoverTrigger } from "effect/ui/kit"
/// <reference types="effect/ui/html/MarkdownContent" />
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { generateImgAttrs } from "@/lib/generate-img-attrs"
import { CONTENT_VARIANT_WIDTH, variantWebPath } from "@/lib/image-variant-paths"
import { slugify } from "@/utils/shared-functions"
import { GuideInlineIslands, GuideIslands, TipName } from "./islands"
import { tipOf } from "./tips"
import trialByOrdeal from "./trial-by-ordeal.md"
import richStyles from "@/rich-text.module.css"

const TIP_POPUP = "guide-tip"

const IMAGE_POPUP = "guide-image"

const document = Markdown.decodeDocument(trialByOrdeal)

const map = getMapByKey("dead-of-the-night").pipe(Option.getOrThrow)

const game = getGameByKey(map.game).pipe(Option.getOrThrow)

/** The plain text of some inline nodes, for heading ids and the contents list. */
const textOf = (inlines: ReadonlyArray<Markdown.Inline>): string =>
	Arr.join(
		Arr.map(inlines, node =>
			Predicate.isTagged(node, "Text") || Predicate.isTagged(node, "InlineCode")
				? node.value
				: "content" in node
					? textOf(node.content)
					: "",
		),
		"",
	)

const sections = Arr.flatMap(document.blocks, block =>
	Predicate.isTagged(block, "Heading") && block.level === 2 ? [textOf(block.content)] : [],
)

/**
 * A tooltip trigger's id carries what it shows, so the one shared popover can draw the card of
 * whichever trigger opened it.
 */
const tipId = (name: TipName, id: string, game: string | undefined, occurrence: number) =>
	Arr.join(["tip", name, id, game ?? "", String(occurrence)], "~")

const decodeTipName = Schema.decodeUnknownOption(TipName)

const tipOfId = (triggerId: string | null) => {
	const [, name, id, game] = Str.split("~")(triggerId ?? "")

	return Option.flatMap(decodeTipName(name), tipName =>
		tipOf(tipName, id ?? "", game === "" ? undefined : game),
	)
}

const OpenImage = Schema.Struct({ id: Schema.String, src: Schema.String, caption: Schema.String })

const GuideMessage = UiSchema.TaggedEnum({
	RequestedOpenTip: { triggerId: Schema.NullOr(Schema.String) },
	RequestedCloseTip: {},
	PressedImage: { image: OpenImage },
	RequestedCloseImage: {},
	PressedVideo: { video: Schema.String },
})

/** Scrolls a carousel by one slide when its arrows are pressed. Swiping is the browser's own. */
const Carousels = Mount.make("Carousels", {}, (node: HTMLElement) => {
	const onClick = (event: MouseEvent) => {
		const button =
			event.target instanceof Element
				? event.target.closest<HTMLElement>("[data-carousel-step]")
				: null

		const track = button?.parentElement?.querySelector<HTMLElement>(".guide-carousel-track")

		if (button == null || track == null) return
		const step = button.dataset["carouselStep"] === "next" ? 1 : -1

		track.scrollBy({ left: step * track.clientWidth, behavior: "smooth" })
	}

	return Effect.acquireRelease(
		Effect.sync(() => node.addEventListener("click", onClick)),
		() => Effect.sync(() => node.removeEventListener("click", onClick)),
	).pipe(Effect.andThen(Effect.never))
})

const youTubeId = (video: string) =>
	Option.getOrElse(Option.fromNullishOr(/[?&]v=([\w-]{11})/.exec(video)?.[1]), () => video)

export const GuidePage = Html.component({
	name: "GuidePage",
	model: Schema.Struct({
		tip: Schema.NullOr(Schema.String),
		image: Schema.NullOr(OpenImage),
		playing: Schema.Array(Schema.String),
	}),
	message: GuideMessage,
}).make({
	init: () => ({ tip: null, image: null, playing: [] }),
	update: {
		RequestedOpenTip: ($, { triggerId }) => $.evolve({ tip: triggerId }),
		RequestedCloseTip: $ => $.evolve({ tip: null }),
		PressedImage: ($, { image }) => $.evolve({ image }),
		RequestedCloseImage: $ => $.evolve({ image: null }),
		PressedVideo: ($, { video }) => $.evolve({ playing: [...$.model.playing, video] }),
	},
	// Dark only, for the spike. The site's theme switch comes with its header.
	head: () => [Head.title(`${map.title} Main Quest`), HtmlHead.htmlClass("dark")],
	view: (h, model) => {
		const tip = (name: TipName, id: string, gameKey: string | undefined, occurrence: number) => {
			const found = tipOf(name, id, gameKey)

			if (Option.isNone(found)) return h.span.children(`[MISSING_${Str.toUpperCase(name)}]`)
			const triggerId = tipId(name, id, gameKey, occurrence)

			return PopoverTrigger(h, {
				element: h.button
					.attr("id", triggerId)
					.class("guide-tip group inline-flex cursor-default items-baseline gap-0.5 text-left"),
				props: { open: model.tip === triggerId, popupId: TIP_POPUP, openOnHover: true, delay: 300 },
			}).children(
				...(found.value.icon === undefined
					? []
					: [
							h.img.class("my-auto h-[1.35em] w-auto").attrs({
								src: found.value.icon,
								alt: "",
								loading: "lazy",
								decoding: "async",
							}),
						]),
				h.span
					.class(
						`underline decoration-dotted underline-offset-4 group-hover:no-underline ${found.value.tone}`,
					)
					.children(found.value.title),
			)
		}

		const image = (
			{ src, caption, alt, width }: typeof GuideIslands.Image.Type,
			occurrence: number,
		) => {
			const id = `image-${occurrence}`
			const smaller = width !== undefined && width > CONTENT_VARIANT_WIDTH

			return h.figure
				.class("relative mt-8 w-full")
				.attr("data-breakout", "")
				.children(
					DialogTrigger(h, {
						element: h.button.attr("id", id).class("w-full cursor-zoom-in"),
						props: { open: model.image?.id === id, popupId: IMAGE_POPUP },
						onPress: GuideMessage.PressedImage({ image: { id, src, caption: caption ?? "" } }),
					}).children(
						h.img.class("aspect-video w-full rounded-lg object-cover").attrs({
							src,
							srcset: smaller
								? `${variantWebPath(src, CONTENT_VARIANT_WIDTH)} ${CONTENT_VARIANT_WIDTH}w, ${src} ${width}w`
								: undefined,
							sizes: smaller ? "(max-width: 828px) 100vw, 1200px" : undefined,
							width: "776",
							height: "436",
							alt: alt ?? caption ?? "",
							loading: "lazy",
							decoding: "async",
						}),
					),
					...(caption === undefined
						? []
						: [
								h.figcaption
									.class("mt-2 text-center text-sm text-muted-foreground")
									.children(caption),
							]),
				)
		}

		const video = ({ video: link }: typeof GuideIslands.YouTube.Type) => {
			const id = youTubeId(link)

			return h.div
				.class("not-typeset relative mt-8 aspect-video w-full overflow-hidden rounded-lg")
				.children(
					model.playing.includes(id)
						? h.iframe.class("absolute inset-0 size-full").attrs({
								src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`,
								title: "Video Guide",
								allow: "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture",
								allowfullscreen: "",
							})
						: h.button
								.class("group absolute inset-0 size-full")
								.attr("aria-label", "Play the video guide")
								.on("click", GuideMessage.PressedVideo({ video: id }))
								.children(
									h.img.class("size-full object-cover").attrs({
										src: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
										alt: "",
										loading: "lazy",
										decoding: "async",
									}),
									h.span
										.class(
											"absolute top-1/2 left-1/2 grid h-12 w-17 -translate-1/2 place-items-center rounded-xl bg-red-600 text-2xl text-white group-hover:bg-red-500",
										)
										.children("▶"),
								),
				)
		}

		const body = Markdown.view(h, document, {
			views: {
				Heading: (h, heading, content) => {
					const id = slugify(textOf(heading.content))

					if (heading.level === 2) return h.h2.attr("id", id).children(...content)

					if (heading.level === 3) return h.h3.attr("id", id).children(...content)

					return h.h4.attr("id", id).children(...content)
				},
			},
			islands: Markdown.islandsFor(GuideIslands, {
				Image: (_, attributes, _content, occurrence) => image(attributes, occurrence),
				Carousel: (h, _, content) =>
					h.div
						.class("guide-carousel relative mt-8")
						.attr("data-breakout", "")
						.children(
							h.div.class("guide-carousel-track").children(...content),
							h.button
								.class("guide-carousel-step left-2")
								.attr("data-carousel-step", "prev")
								.attr("aria-label", "Previous image")
								.children("‹"),
							h.button
								.class("guide-carousel-step right-2")
								.attr("data-carousel-step", "next")
								.attr("aria-label", "Next image")
								.children("›"),
						),
				YouTube: (_, attributes) => video(attributes),
			}),
			inlineIslands: Markdown.islandsFor(GuideInlineIslands, {
				Zombie: (_, { id, game }, _content, occurrence) => tip("Zombie", id, game, occurrence),
				Perk: (_, { id, game }, _content, occurrence) => tip("Perk", id, game, occurrence),
				Elixir: (_, { id }, _content, occurrence) => tip("Elixir", id, undefined, occurrence),
				PerkList: (h, _, content) =>
					h.span.class("flex flex-col items-start gap-1").children(...content),
			}),
		})

		const openTip = tipOfId(model.tip)

		const tipCard = Popover(h, {
			props: {
				open: model.tip !== null,
				id: TIP_POPUP,
				triggerId: model.tip,
				side: "top",
				sideOffset: 8,
				collisionPadding: 16,
			},
			onEmit: {
				RequestedOpen: ({ triggerId }) => GuideMessage.RequestedOpenTip({ triggerId }),
				RequestedClose: () => GuideMessage.RequestedCloseTip(),
				Settled: () => undefined,
			},
			view: popover =>
				popover.portal(h.div)?.children(
					popover.positioner(h.div).children(
						popover
							.popup(h.div)
							.class(
								"w-sm max-w-[calc(100vw-2rem)] rounded-md bg-background shadow-lg ring-2 ring-border",
							)
							.children(
								...Option.match(openTip, { onNone: () => [], onSome: found => [found.card(h)] }),
							),
					),
				) ?? View.text(""),
		})

		const imageViewer = Dialog(h, {
			props: { open: model.image !== null, triggerId: model.image?.id ?? null },
			onEmit: {
				RequestedOpen: () => undefined,
				RequestedClose: () => GuideMessage.RequestedCloseImage(),
				Settled: () => undefined,
			},
			view: dialog =>
				dialog.portal(h.div)?.children(
					dialog.backdrop(h.div.class("fixed inset-0 z-40 bg-black/70")),
					dialog
						.popup(h.div)
						.attr("id", IMAGE_POPUP)
						.class("fixed top-1/2 left-1/2 z-50 w-[90vw] max-w-7xl -translate-1/2")
						.children(
							dialog
								.title(h.h2)
								.class("sr-only")
								.children(model.image?.caption ?? "Image"),
							dialog
								.close(h.button)
								.class("block w-full cursor-zoom-out")
								.attr("aria-label", "Close")
								.children(
									h.img.class("w-full rounded-lg").attrs({
										src: model.image?.src ?? "",
										alt: model.image?.caption ?? "",
									}),
								),
						),
				) ?? View.text(""),
		})

		const header = generateImgAttrs(map.image, "(max-width: 1280px) 100vw, 1280px")

		return h.main.class("flex w-full justify-center").children(
			h.div.class("flex w-full flex-col xl:flex-row-reverse").children(
				h.nav
					.class("sticky top-8 hidden h-fit w-64 shrink-0 p-4 text-sm xl:block")
					.attr("aria-label", "On this page")
					.children(
						h.p.class("mb-2 font-semibold").children("On this page"),
						h.ul.class("flex flex-col gap-1").children(
							...Arr.map(sections, title =>
								h.li.children(
									h.a
										.class("text-muted-foreground hover:text-foreground")
										.attr("href", `#${slugify(title)}`)
										.children(title),
								),
							),
						),
					),
				h.article.class("flex w-full min-w-0 flex-col items-center").children(
					h.img.class("mx-auto w-full max-w-7xl xl:mt-8 xl:rounded-lg").attrs({
						src: header.src,
						srcset: header.srcSet,
						sizes: header.sizes,
						width: "1280",
						height: "720",
						alt: map.title,
						fetchpriority: "high",
					}),
					h.div
						.class(
							"mt-8 mb-4 flex w-full max-w-7xl flex-col gap-2 border-b-2 px-4 pb-6 md:flex-row md:items-center md:justify-between md:px-8",
						)
						.children(
							h.h1
								.class(
									"text-gradient text-3xl font-extrabold md:text-4xl lg:text-5xl dark:dark-text-gradient",
								)
								.children(map.title),
							h.span
								.class(
									"w-fit rounded-md bg-brand-surface px-2 py-0.5 text-sm text-brand-foreground",
								)
								.children(game.title),
						),
					h.div
						.attr("id", "body")
						.class(
							`typeset relative mx-auto w-full max-w-6xl px-4 ${richStyles.body} ${richStyles.guide}`,
						)
						.onMount(Carousels())
						.children(body),
				),
			),
			tipCard,
			imageViewer,
		)
	},
})
