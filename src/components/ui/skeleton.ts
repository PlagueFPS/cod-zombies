import type { Styled } from "@/types/styled"
import type { Html } from "effect/ui/html"
import { cn } from "cn"

export const Skeleton = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	h.div.class(cn("animate-pulse rounded-md bg-muted", className)).attr("data-slot", "skeleton")
