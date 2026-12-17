import type { GuideImage } from "@/guides/guide"
import type { Slot } from "@/types/ui"
import { cn } from "cn"
import { Array as Arr, Schema } from "effect"
import { Mount, UiSchema } from "effect/ui"
import { Html, HtmlKeyboard } from "effect/ui/html"
import { DialogTrigger } from "effect/ui/kit"
import { ChevronLeft, ChevronRight } from "lucide"
import { FeaturedImage } from "@/components/featured-image"
import { Icon } from "@/components/icons/icon"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Slides } from "@/guides/slides"
import { GuideIslands } from "@/guides/vocabulary"
import { getGuideImageVariants } from "@/utils/images/generate-img-attrs"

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

/**
 * The viewer's first two rows, which every slide shares: its picture in the first and its caption in
 * the second. So pictures of any shape sit on one line, and the arrows on it stay put.
 */
const pictureAndCaption = cn("row-span-2 grid grid-rows-subgrid")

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
			inViewer,
			instant,
			content,
		}: {
			readonly inViewer: boolean
			readonly instant: boolean
			readonly content: (slide: GuideImage, index: number) => Slot<typeof Message.Type>
		}) =>
			h.div
				.class(cn("overflow-hidden", inViewer && cn(pictureAndCaption, "col-start-1 row-start-1")))
				.onMount(
					Slides({ index: current, instant }).pipe(Mount.map(index => Message.MovedTo({ index }))),
				)
				.children(
					h.div
						.class(
							cn(
								"touch-pan-y touch-pinch-zoom",
								inViewer
									? cn(pictureAndCaption, "auto-cols-[100%] grid-flow-col")
									: "-ml-4 flex min-w-0",
							),
						)
						.children(
							...Arr.map(slides, (slide, index) =>
								h.div
									.class(
										cn(
											inViewer
												? cn(pictureAndCaption, "min-w-0")
												: "min-w-0 shrink-0 grow-0 basis-full pl-4",
										),
									)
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
						"pointer-events-auto z-30 touch-manipulation self-center rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:active:scale-100",
						className,
					),
				})
					// Not `disabled`, which would drop the focus at either end, and the arrow keys with it.
					.attr("aria-disabled", current === (isPrevious ? 0 : count - 1) ? "true" : undefined)
					.on("click", isPrevious ? Message.PressedPrevious() : Message.PressedNext())
					.children(
						Icon(h, isPrevious ? ChevronLeft : ChevronRight),
						h.span.class(cn("sr-only")).children(isPrevious ? "Previous slide" : "Next slide"),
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
			.class(cn("relative w-full min-w-0"))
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
					inViewer: false,
					// The viewer moved it, behind the backdrop.
					instant: isExpanded,
					content: ({ src, caption, alt, width }, index) =>
						h.div.class(cn("relative mt-8 w-full")).children(
							DialogTrigger(h, {
								element: h.button.id(triggerId(index)).class(cn("relative z-20 w-full")),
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
									class: cn("cursor-zoom-in rounded-lg"),
								}),
							),
						),
				}),
				count > 1 && [
					// Over the picture, whatever the height of the caption under it: the arrows in its middle and
					// the dots at its bottom edge. An empty box as wide as the picture gives the overlay its
					// height.
					h.div
						.class(
							cn("pointer-events-none absolute inset-x-0 top-8 grid *:col-start-1 *:row-start-1"),
						)
						.children(
							h.div.class(cn("aspect-video w-[calc(min(100%+1rem,90vw)-1rem)]")),
							arrow("previous", "ml-2 justify-self-start md:ml-4"),
							arrow(
								"next",
								// The picture can be narrower than the carousel. This counts from its own edge.
								"mr-[calc(100%-min(100%+1rem,90vw)+1.5rem)] justify-self-end md:mr-[calc(100%-min(100%+1rem,90vw)+2rem)]",
							),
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
					class: cn("cursor-zoom-out border-none bg-transparent p-0 ring-0 sm:max-w-[90vw]"),
					// The first button in it is the previous arrow, which does nothing on the first slide.
					focused: h.div
						.class(cn("relative grid w-full min-w-0 grid-cols-[minmax(0,1fr)] outline-none"))
						.on("keydown", keyboard, { preventDefault: true })
						.children(
							h.div
								.class(cn("contents"))
								.on("click", Message.Toggled({ isExpanded: false }))
								.children(
									row({
										inViewer: true,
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
												figureClass: cn(
													pictureAndCaption,
													"justify-items-center rounded-lg bg-background text-foreground shadow-lg [&>figcaption]:m-0 [&>figcaption]:w-full [&>figcaption]:px-4 [&>figcaption]:py-3 [&>figcaption]:text-center [&>figcaption]:text-base [&>figcaption]:leading-relaxed",
												),
												class: cn(
													"aspect-auto h-auto max-h-[calc(100dvh-12rem)] rounded-lg object-contain",
												),
											}),
									}),
								),
							count > 1 && [
								arrow("previous", "col-start-1 row-start-1 ml-2 justify-self-start md:ml-4"),
								arrow("next", "col-start-1 row-start-1 mr-2 justify-self-end md:mr-4"),
								dots("row-start-3 mx-auto mt-3 flex"),
							],
						),
				}),
			)
	},
})
