import { Effect } from "effect"
import { HtmlSubscription } from "effect/ui/html"

/** Runs `run` on the next frame. Returns the function that calls it off. */
export const onNextFrame = (frames: HtmlSubscription.AnimationFrames, run: () => void) => {
	const stop = frames.listen(() => {
		stop()
		run()
	})

	return stop
}

/** Calls `draw` on every frame with how far along it is, from 0 now to 1 after `ms`, then ends. */
export const drawOverFrames = (ms: number, draw: (progress: number) => void) =>
	HtmlSubscription.AnimationFrames.use(frames =>
		Effect.callback<void>(resume => {
			const start = frames.now()
			draw(0)

			const stop = frames.listen(now => {
				const progress = Math.min(Math.max(now - start, 0) / ms, 1)
				draw(progress)

				if (progress < 1) return
				stop()
				resume(Effect.void)
			})

			return Effect.sync(stop)
		}),
	)
