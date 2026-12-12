import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export const ExternalLink = <M>(
	h: Html.H<M>,
	{ href, class: className }: Styled & { readonly href: string },
) =>
	h.a
		.class(cn("text-primary hover:underline", className))
		.attrs({ href, target: "_blank", rel: "noopener noreferrer" })
