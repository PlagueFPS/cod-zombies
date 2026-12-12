import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export const ErrorTitle = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.h1.class(
		cn(
			"bg-linear-to-b from-[#545454] to-black bg-clip-text pb-2 text-center text-4xl font-extrabold tracking-tight text-transparent md:text-5xl lg:text-6xl dark:from-white dark:to-[#adadad]",
			className,
		),
	)

export const ErrorDescription = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.p.class(cn("max-w-[80ch] text-base lg:text-lg", className))
