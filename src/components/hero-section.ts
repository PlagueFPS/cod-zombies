import type { Html } from "effect/ui/html"

export const HeroSection = <M>(h: Html.H<M>) =>
	h.section
		.class("flex max-w-2xl flex-col items-center justify-center gap-4 text-center")
		.children(
			h.h1
				.class(
					"flex flex-col text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl lg:text-6xl",
				)
				.children(
					h.span.class("text-gradient dark:dark-text-gradient").children("Unlock the Secrets of"),
					h.span
						.class("flex items-center justify-center gap-2")
						.children(
							h.span.class("text-gradient pb-2 dark:dark-text-gradient").children("Call of Duty:"),
							h.span.class("text-primary-gradient pb-2").children("Zombies"),
						),
				),
			h.p
				.class("text-foreground/75 md:text-lg")
				.children(
					"Explore our comprehensive guides to the most challenging and rewarding Main Quests, Side Quests, Cursed Relics, and more in Call of Duty: Zombies.",
				),
		)
