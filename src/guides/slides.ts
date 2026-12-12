import { Effect, Queue, Schema, Stream } from "effect"
import { Mount } from "effect/ui"
import EmblaCarousel from "embla-carousel"

/**
 * Makes a row of slides swipeable and draggable, and reports the slide it settles on. `index` is
 * the slide to show. `instant` skips the glide, for a change the reader made somewhere else.
 */
export const Slides = Mount.makeStream(
	"Slides",
	{ args: { index: Schema.Finite, instant: Schema.Boolean } },
	(viewport: HTMLElement, { index }, changes) =>
		Stream.callback<number>(
			Effect.fnUntraced(function* (queue) {
				const embla = yield* Effect.acquireRelease(
					Effect.sync(() => EmblaCarousel(viewport, { startIndex: index })),
					embla => Effect.sync(() => embla.destroy()),
				)

				embla.on("select", () => Queue.offerUnsafe(queue, embla.selectedScrollSnap()))

				yield* Stream.runForEach(changes, ({ index, instant }) =>
					Effect.sync(() => {
						if (embla.selectedScrollSnap() !== index) embla.scrollTo(index, instant)
					}),
				).pipe(Effect.forkScoped)
			}),
		),
)
