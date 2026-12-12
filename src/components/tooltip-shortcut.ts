import type { Html } from "effect/ui/html"
import { Shortcut } from "@/components/shortcut"

/**
 * A button tooltip's content: what the button does, then its shortcut. Leave the label out when the
 * button already says it, so the tooltip doesn't repeat the button.
 */
export const TooltipShortcut = <M>(
	h: Html.H<M>,
	{ label = "Shortcut", keys }: { readonly label?: string; readonly keys: string },
) => h.span.class("flex items-center gap-2").children(label, Shortcut(h, { keys, class: "-mr-1" }))
