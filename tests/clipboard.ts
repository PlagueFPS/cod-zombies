import { Effect } from "effect"
import { vi } from "vite-plus/test"

type ClipboardWriter = Pick<Clipboard, "writeText">

/** Stands in for the browser's clipboard until the test ends. `undefined` is a browser without one. */
export const useClipboard = (clipboard: ClipboardWriter | undefined) =>
	Effect.acquireRelease(
		Effect.sync(() =>
			Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true }),
		),
		() => Effect.sync(() => Reflect.deleteProperty(navigator, "clipboard")),
	)

/** A clipboard that takes every write. Returns the spy that saw them. */
export const useWorkingClipboard = Effect.gen(function* () {
	const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
	yield* useClipboard({ writeText })

	return writeText
})
