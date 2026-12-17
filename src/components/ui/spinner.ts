import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Loader2 } from "lucide"
import { Icon } from "@/components/icons/icon"

export const Spinner = <M>(h: Html.H<M>, { class: className }: Styled = {}) =>
	Icon(h, Loader2, cn("size-4 animate-spin", className)).attrs({
		role: "status",
		"aria-label": "Loading",
		"aria-hidden": undefined,
	})
