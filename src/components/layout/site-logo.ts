import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Image } from "@/components/image"

export const SiteLogo = <M>(h: Html.H<M>, link: Html.Element<M, never, any, any, "a">) =>
	link.attrs({ href: "/", "aria-label": "Go to Home Page" }).children(
		Image(h, {
			src: "/logo.webp",
			width: 20,
			height: 20,
			alt: "Call of Duty: Zombies Guides Logo",
			class: cn("size-5 rounded"),
			loading: "eager",
			fade: false,
		}),
		h.span
			.class(cn("text-center text-xl font-extrabold"))
			.children(
				h.span.class(cn("text-gradient dark:dark-text-gradient")).children("COD:"),
				h.span.class(cn("ml-0.5 text-primary-gradient")).children("ZG"),
			),
	)
