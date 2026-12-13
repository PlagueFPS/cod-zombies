import type { GuideImage } from "@/guides/guide"
import type { Slot } from "@/types/view"
import { cn } from "cn"
import { Array as Arr, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { Html, HtmlKeyboard } from "effect/ui/html"
import { DialogTrigger } from "effect/ui/kit"
import { ChevronLeft, ChevronRight } from "lucide"
import { FeaturedImage } from "@/components/featured-image"
import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Slides } from "@/guides/slides"
import { GuideIslands } from "@/guides/vocabulary"
import { getGuideImageVariants } from "@/lib/generate-img-attrs"

const Message = UiSchema.TaggedEnum({
	MovedTo: { index: Schema.Finite },
	PressedPrevious: {},
	PressedNext: {},
	PressedSlide: { index: Schema.Finite },
	Toggled: { isExpanded: Schema.Boolean },
})

const keyboard = HtmlKeyboard.shortcuts([
	{ key: "ArrowLeft", message: Message.PressedPrevious(), repeat: true },
	{ key: "ArrowRight", message: Message.PressedNext(), repeat: true },
])

/** Images in a row, one shown at a time. Pressing one opens the row in a viewer that fills the screen. */
export const Carousel = Html.component({
	name: "Carousel",
	props: Schema.Struct({
		/** Tells apart the carousels of a page. */
		id: Schema.String,
		slides: Schema.Array(GuideIslands.Image),
	}),
	// The row and its viewer show the same slide.
	model: Schema.Struct({ index: Schema.Finite, isExpanded: Schema.Boolean }),
	message: Message,
	restore: false,
}).make({
	init: () => ({ index: 0, isExpanded: false }),
	update: {
		MovedTo: ($, { index }) => $.evolve({ index }),
		PressedPrevious: $ => $.evolve({ index: Math.max(0, $.model.index - 1) }),
		PressedNext: $ => $.evolve({ index: Math.min($.props.slides.length - 1, $.model.index + 1) }),
		PressedSlide: $ => $.evolve({ isExpanded: true }),
		Toggled: ($, { isExpanded }) => $.evolve({ isExpanded }),
	},
	view: (h, { index: current, isExpanded }) => {
		const { id, slides } = h.props
		const count = slides.length
		const popupId = `${id}-viewer`
		const triggerId = (index: number) => `${id}-${index}`

		const row = ({
			gap,
			instant,
			content,
		}: {
			readonly gap: boolean
			readonly instant: boolean
			readonly content: (slide: GuideImage, index: number) => Slot<typeof Message.Type>
		}) =>
			h.div
				.class("overflow-hidden")
				.onMount(
					Slides({ index: current, instant }).pipe(Mount.map(index => Message.MovedTo({ index }))),
				)
				.children(
					h.div.class(cn("flex touch-pan-y touch-pinch-zoom", gap && "-ml-4 min-w-0")).children(
						...Arr.map(slides, (slide, index) =>
							h.div
								.class(cn("min-w-0 shrink-0 grow-0 basis-full", gap && "pl-4"))
								.attrs({
									role: "group",
									"aria-roledescription": "slide",
									"aria-label": `${index + 1} of ${count}`,
								})
								.children(content(slide, index)),
						),
					),
				)

		const arrow = (direction: "previous" | "next", className: string) => {
			const isPrevious = direction === "previous"

			return (
				Button(h, {
					size: "icon",
					class: cn(
						"absolute top-1/2 -translate-y-1/2 touch-manipulation rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:active:scale-100",
						className,
					),
				})
					// Not `disabled`, which would drop the focus at either end, and the arrow keys with it.
					.attr("aria-disabled", current === (isPrevious ? 0 : count - 1) ? "true" : undefined)
					.on("click", isPrevious ? Message.PressedPrevious() : Message.PressedNext())
					.children(
						Icon(h, isPrevious ? ChevronLeft : ChevronRight),
						h.span.class("sr-only").children(isPrevious ? "Previous slide" : "Next slide"),
					)
			)
		}

		const dots = (className: string) =>
			h.div
				.class(
					cn(
						"pointer-events-auto z-10 inline-flex w-fit items-center justify-center gap-1 rounded-full border border-input/30 bg-black/65 px-2 py-1.5 shadow-lg backdrop-blur-md supports-[backdrop-filter]:bg-black/45 dark:border-input",
						className,
					),
				)
				.attrs({ role: "group", "aria-label": "Carousel slides" })
				.children(
					...Arr.makeBy(count, index =>
						Button(h, {
							size: "icon-xs",
							class: cn(
								"h-2 w-2 shrink-0 rounded-full transition-[background-color,transform] duration-200 md:h-2.5 md:w-2.5",
								index === current ? "scale-110 bg-primary" : "bg-white/55 hover:bg-white/75",
							),
						})
							.attrs({
								"aria-current": index === current ? "true" : "false",
								"aria-label": `Slide ${index + 1} of ${count}`,
							})
							.on("click", Message.MovedTo({ index })),
					),
				)

		return h.div
			.class("relative w-full min-w-0")
			.attrs({
				role: "region",
				"aria-roledescription": "carousel",
				"aria-label": "Images",
				"data-slot": "carousel",
				"data-breakout": "",
			})
			.on("keydown", keyboard, { preventDefault: true })
			.children(
				row({
					gap: true,
					// The viewer moved it, behind the backdrop.
					instant: isExpanded,
					content: ({ src, caption, alt, width }, index) =>
						h.div.class("relative mt-8 w-full").children(
							DialogTrigger(h, {
								element: h.button.id(triggerId(index)).class("relative z-20 w-full"),
								props: { open: isExpanded && index === current, popupId },
								onPress: Message.PressedSlide({ index }),
							}).children(
								FeaturedImage(h, {
									image: src,
									variants: getGuideImageVariants(src, width),
									width: 776,
									height: 436,
									caption,
									alt: alt ?? caption ?? "",
									sizes: "(max-width: 828px) 100vw, 1200px",
									class: "cursor-zoom-in rounded-lg",
								}),
							),
						),
				}),
				count > 1 && [
					arrow("previous", "left-2 md:left-4"),
					arrow("next", "right-5 md:right-4"),
					// In the middle of the carousel, over the bottom edge of the picture whatever the height of the
					// caption under it. An empty box as wide as the picture gives the overlay its height.
					h.div
						.class("pointer-events-none absolute inset-x-0 top-8 grid *:col-start-1 *:row-start-1")
						.children(
							h.div.class("aspect-video w-[calc(min(100%+1rem,90vw)-1rem)]"),
							dots("mb-3 self-end justify-self-center"),
						),
				],
				Dialog(h, {
					id: popupId,
					open: isExpanded,
					triggerId: triggerId(current),
					onToggle: isExpanded => Message.Toggled({ isExpanded }),
					title: "Image carousel",
					hideTitle: true,
					description:
						"Swipe or use the arrow keys and navigation buttons to browse the images. Click the image or outside the viewer to close it.",
					hideDescription: true,
					hideClose: true,
					class: "cursor-zoom-out border-none bg-transparent p-0 ring-0 sm:max-w-[90vw]",
					// The first button in it is the previous arrow, which does nothing on the first slide.
					focused: h.div
						.class("relative w-full min-w-0 outline-none")
						.on("keydown", keyboard, { preventDefault: true })
						.children(
							h.div
								.class("contents")
								.on("click", Message.Toggled({ isExpanded: false }))
								.children(
									row({
										gap: false,
										instant: false,
										content: ({ src, caption, alt, width }) =>
											FeaturedImage(h, {
												image: src,
												variants: getGuideImageVariants(src, width),
												width: 1920,
												height: 1080,
												caption,
												alt: alt ?? caption ?? "",
												sizes: "(max-width: 1920px) 100vw, 1920px",
												figureClass:
													"rounded-lg bg-background text-foreground shadow-lg [&>figcaption]:m-0 [&>figcaption]:w-full [&>figcaption]:px-4 [&>figcaption]:py-3 [&>figcaption]:text-center [&>figcaption]:text-base [&>figcaption]:leading-relaxed",
												class:
													"aspect-auto h-auto max-h-[calc(100dvh-12rem)] rounded-lg object-contain",
											}),
									}),
								),
							count > 1 && [
								arrow("previous", "left-2 md:left-4"),
								arrow("next", "right-2 md:right-4"),
								dots("mx-auto mt-3 flex"),
							],
						),
				}),
			)
	},
})
