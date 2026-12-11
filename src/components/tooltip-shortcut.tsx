import type { RegisterableHotkey } from "@tanstack/react-hotkeys"
import { Shortcut } from "@/components/shortcut"

/**
 * A button tooltip's content: what the button does, then its shortcut. Leave the label out when the
 * button already says it, so the tooltip doesn't repeat the button.
 */
export function TooltipShortcut({
	label = "Shortcut",
	shortcut,
}: {
	label?: string | undefined
	shortcut: RegisterableHotkey
}) {
	return (
		<span className="flex items-center gap-2">
			{label}
			<Shortcut shortcut={shortcut} size="sm" className="-mr-1" />
		</span>
	)
}
