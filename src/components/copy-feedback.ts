import type { Html } from "effect/ui/html"
import type { IconNode } from "lucide"
import { Clipboard } from "@effect/platform-browser"
import { cn } from "cn"
import { Effect, Layer, Schema, Stream } from "effect"
import { Command } from "effect/ui"
import { Check, X } from "lucide"
import { Icon } from "@/components/icons/icon"

export const CopyStatus = Schema.Literals(["idle", "copied", "failed"])

export type CopyStatus = typeof CopyStatus.Type

export const COPY_SWAP =
	"transition-[opacity,scale,filter] duration-200 ease-out motion-reduce:transition-opacity"

export const COPY_SWAP_HIDDEN =
	"opacity-0 scale-75 blur-[2px] motion-reduce:scale-100 motion-reduce:blur-none"

/**
 * Copies `text` for a button that is its own feedback: it reports `copied` or `failed`, then
 * `idle` 3 seconds later. A repeat copy starts the 3 seconds over.
 * Put the result in a `role="status"` element too, so screen readers hear it.
 */
export class CopyText extends Command.Service<CopyText>()("clipboard/CopyText", {
	args: { text: Schema.String },
	success: CopyStatus,
	stream: true,
	mode: "switch",
}) {
	static readonly layerNoDeps = this.toLayer(
		Effect.gen(function* () {
			const clipboard = yield* Clipboard.Clipboard

			return ({ text }) =>
				Stream.fromEffect(
					clipboard.writeString(text).pipe(
						Effect.as<CopyStatus>("copied"),
						Effect.catchTag("ClipboardError", () => Effect.succeed<CopyStatus>("failed")),
					),
				).pipe(
					Stream.concat(
						Stream.fromEffect(Effect.sleep("3 seconds").pipe(Effect.as<CopyStatus>("idle"))),
					),
				)
		}),
	)

	static readonly layer = this.layerNoDeps.pipe(Layer.provide(Clipboard.layer))
}

/** The text color of a copy button that shows its result. Put it last, so it wins. */
export const copyStatusClass = (status: CopyStatus) =>
	cn({
		"text-success hover:text-success": status === "copied",
		"text-destructive hover:text-destructive": status === "failed",
	})

interface CopyStatusIconOptions {
	readonly status: CopyStatus
	readonly icon: IconNode
	readonly class: string
}

/** The idle icon, a check and an X share one grid cell and crossfade; the blur makes the swap read as one change. */
export const CopyStatusIcon = <M>(
	h: Html.H<M>,
	{ status, icon, class: className }: CopyStatusIconOptions,
) => {
	const layer = (shownWhen: CopyStatus) =>
		cn(className, COPY_SWAP, { [COPY_SWAP_HIDDEN]: status !== shownWhen })

	return h.span
		.class("inline-grid *:[grid-area:1/1]")
		.children(
			Icon(h, icon, layer("idle")),
			Icon(h, Check, layer("copied")),
			Icon(h, X, layer("failed")),
		)
}
