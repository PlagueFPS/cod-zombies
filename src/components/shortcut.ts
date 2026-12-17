import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import type { IconNode } from "lucide"
import { cn } from "cn"
import { Array as Arr, Predicate, String as Str } from "effect"
import { Icon } from "@/components/icons/icon"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { classTable } from "@/utils/class-table"

const variants = classTable({
	default:
		"border-input bg-muted text-muted-foreground shadow-sm dark:border-input dark:bg-input/30 dark:text-foreground/60 dark:shadow-none",
	outline: "border-input bg-transparent text-muted-foreground",
	ghost:
		"border-muted bg-muted text-muted-foreground dark:border-input dark:bg-input/30 dark:text-foreground/60",
})

const keyLabels = new Map([
	["Mod", "Ctrl"],
	["Escape", "Esc"],
	["Enter", "↵"],
	["ArrowLeft", "←"],
	["ArrowRight", "→"],
])

/** A Mac shows its own symbols, with ⌘ last of the modifiers. */
const macKeyLabels = new Map([
	["Mod", "⌘"],
	["Alt", "⌥"],
	["Shift", "⇧"],
	["Escape", "Esc"],
	["Enter", "↵"],
	["ArrowLeft", "←"],
	["ArrowRight", "→"],
])

const label = (key: string, labels: ReadonlyMap<string, string>) => labels.get(key) ?? key

/** `Mod+Shift+C` as a Windows or Linux keyboard names it: `Ctrl+Shift+C`. */
export const shortcutLabel = (shortcut: string): string =>
	Arr.join(
		Arr.map(Str.split(shortcut, "+"), key => label(key, keyLabels)),
		"+",
	)

const macShortcutLabel = (shortcut: string): string => {
	const keys = Str.split(shortcut, "+")
	const modifiers = ["Alt", "Shift", "Mod"]
	const letters = Arr.filter(keys, key => !Arr.contains(modifiers, key))
	const order = Arr.filter(modifiers, key => Arr.contains(keys, key))

	return Arr.join(
		Arr.map([...order, ...letters], key => label(key, macKeyLabels)),
		" ",
	)
}

interface ShortcutOptions extends Styled {
	/** Keys joined with `+`, where `Mod` is Ctrl, or ⌘ on a Mac. Or icons, one key each. */
	readonly keys: string | ReadonlyArray<IconNode>
	readonly variant?: keyof typeof variants | undefined
}

/**
 * Hidden on touch screens, which have no keyboard. The server doesn't know the reader's computer, so
 * both labels are in the page, and `data-mac` on `<html>` picks one before the first paint.
 */
export const Shortcut = <M>(
	h: Html.H<M>,
	{ keys, variant = "default", class: className }: ShortcutOptions,
) => {
	const kbdClass = cn(
		"inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded border px-1.5 py-0.5 text-xs font-medium transition-colors",
		variants[variant],
		className,
	)

	const key = () => Kbd(h, { class: kbdClass })

	if (!Predicate.isString(keys))
		return KbdGroup(h, { class: cn("pointer-coarse:hidden") }).children(
			...Arr.map(keys, icon => key().children(Icon(h, icon))),
		)

	const other = shortcutLabel(keys)
	const mac = macShortcutLabel(keys)

	return KbdGroup(h, { class: cn("pointer-coarse:hidden") }).children(
		other === mac
			? key().children(other)
			: key().children(
					h.span.class(cn("in-data-mac:hidden")).children(other),
					h.span.class(cn("hidden in-data-mac:inline")).children(mac),
				),
	)
}
