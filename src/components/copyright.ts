import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { nowDate } from "@/utils/system-time"

export const Copyright = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div
		.class(
			cn(
				"flex flex-col gap-1.5 border-t py-4 text-xs text-muted-foreground md:border-none md:py-0",
				className,
			),
		)
		.children(
			h.p(`© ${nowDate().getFullYear()} Call of Duty: Zombies Guides`),
			h.p
				.class("max-w-2xl")
				.children(
					"This website is an independent, unofficial Call of Duty: Zombies fan site. It is not affiliated with or endorsed by Activision Blizzard. All trademarks, service marks, trade names, trade dress, product names, and logos appearing on this site are the property of their respective owners.",
				),
		)
