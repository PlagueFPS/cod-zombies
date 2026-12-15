import type { EmblaCarouselType } from "embla-carousel"
import { Array as Arr, Effect, Queue, Schema, Stream } from "effect"
import { Mount } from "effect/ui"
import EmblaCarousel from "embla-carousel"

/** How far from the screen a row starts, so it is ready before it scrolls into view. */
const NEAR = "400px 0px"

/**
 * Makes a row of slides swipeable and draggable, and reports the slide it settles on. `index` is
 * the slide to show. `instant` skips the glide, for a change the reader made somewhere else.
 *
 * Embla measures every slide as it starts, which would lay out the whole guide while the browser
 * takes over the page. A row on its first slide looks the same before it starts, so it waits until
 * it nears the screen, or until it is to show another slide.
 */
export const Slides = Mount.makeStream(
	"Slides",
	{ args: { index: Schema.Finite, instant: Schema.Boolean } },
	(viewport: HTMLElement, { index }, changes) =>
		Stream.callback<number>(
			Effect.fnUntraced(function* (queue) {
				let latest = index
				let embla: EmblaCarouselType | undefined
				let observer: IntersectionObserver | undefined

				const start = () => {
					observer?.disconnect()
					observer = undefined

					if (embla !== undefined) return embla

					const started = EmblaCarousel(viewport, { startIndex: latest })

					started.on("select", () => Queue.offerUnsafe(queue, started.selectedScrollSnap()))
					embla = started

					return started
				}

				yield* Effect.acquireRelease(
					Effect.sync(() => {
						if (latest !== 0 || !("IntersectionObserver" in globalThis)) {
							start()

							return
						}

						observer = new IntersectionObserver(
							entries => {
								if (Arr.some(entries, ({ isIntersecting }) => isIntersecting)) start()
							},
							{ rootMargin: NEAR },
						)
						observer.observe(viewport)
					}),
					() =>
						Effect.sync(() => {
							observer?.disconnect()
							embla?.destroy()
						}),
				)

				yield* Stream.runForEach(changes, ({ index, instant }) =>
					Effect.sync(() => {
						// Only `instant` changed, for a row that hasn't started: it still shows the first slide.
						if (embla === undefined && index === latest) return
						latest = index
						const carousel = start()

						if (carousel.selectedScrollSnap() !== index) carousel.scrollTo(index, instant)
					}),
				).pipe(Effect.forkScoped)
			}),
		),
)
