import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Heart } from "lucide"
import { Icon } from "@/components/icons/icon"
import { buttonClass } from "@/components/ui/button"

export const DonateButton = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.a
		.class(
			buttonClass({
				variant: "outline",
				size: "sm",
				class: cn(
					"flex items-center gap-2 border-donate-border bg-donate text-donate-foreground hover:bg-donate-hover hover:text-donate-foreground dark:border-donate-border dark:bg-donate dark:hover:bg-donate-hover",
					className,
				),
			}),
		)
		.attrs({
			href: "https://ko-fi.com/codzombiesguides",
			target: "_blank",
			rel: "noopener noreferrer",
		})
		.children(Icon(h, Heart, cn("fill-current text-donate-icon")), "Support Us")
