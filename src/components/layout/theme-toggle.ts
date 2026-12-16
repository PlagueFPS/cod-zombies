import { cn } from "cn"
import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { Html, HtmlSubscription } from "effect/ui/html"
import { Moon, Sun } from "lucide"
import { Icon } from "@/components/icons/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip } from "@/components/ui/tooltip"
import { ToggleTheme } from "@/theme"

const ThemeToggleMessage = UiSchema.TaggedEnum({ Toggled: {} })

export const ThemeToggleNoDeps = Html.component({
	name: "ThemeToggle",
	props: Schema.Struct({
		/** Off for a second copy (the mobile menu), so T doesn't toggle twice. */
		hotkey: Schema.Boolean,
		class: Schema.optional(Schema.String),
	}),
	model: Schema.Null,
	message: ThemeToggleMessage,
}).make({
	init: () => null,
	update: $ => $.run(ToggleTheme.make()),
	subscriptions: ({ props }) => [
		props.hotkey &&
			HtmlSubscription.shortcuts([{ key: "t", message: ThemeToggleMessage.Toggled() }]),
	],
	view: h =>
		h.div.class(cn("flex w-fit p-0.5", h.props.class)).children(
			Tooltip(h, {
				trigger: Button(h, { variant: "outline", size: "icon", class: "cursor-pointer" })
					.attr(
						"aria-label",
						h.props.hotkey ? "Toggle Theme; keyboard shortcut is T" : "Toggle Theme",
					)
					.on("click", ThemeToggleMessage.Toggled())
					.children(Icon(h, Sun, "hidden size-4 dark:block"), Icon(h, Moon, "size-4 dark:hidden")),
				content: h.props.hotkey
					? TooltipShortcut(h, { label: "Toggle Theme", keys: "T" })
					: "Toggle Theme",
			}),
		),
})

export const ThemeToggle = ThemeToggleNoDeps.pipe(Component.provide(ToggleTheme.layer))
