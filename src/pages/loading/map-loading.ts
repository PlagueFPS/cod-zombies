import type { Html } from "effect/ui/html"
import { Array as Arr } from "effect"
import { LoaderCircle, PanelLeftClose } from "lucide"
import { Icon } from "@/components/icons/icon"
import { Skeleton } from "@/components/ui/skeleton"

export const MapLoading = <M>(h: Html.H<M>) =>
	h.div
		.class("absolute inset-0 flex")
		.attr("aria-busy", "true")
		.children(
			h.div
				.class("hidden h-full w-72 shrink-0 flex-col overflow-clip border-r bg-background md:flex")
				.children(
					h.div
						.class("flex items-center gap-2 border-b p-2")
						.children(
							Skeleton(h, { class: "h-7 w-50" }),
							Icon(h, PanelLeftClose, "ml-auto size-4"),
						),
					h.div
						.class("flex flex-col gap-4 p-4")
						.children(...Arr.makeBy(12, () => Skeleton(h, { class: "h-10 w-full shrink-0" }))),
				),
			h.div
				.class("dark flex flex-1 items-center justify-center bg-background text-foreground")
				.children(
					h.div
						.class("flex flex-col items-center gap-2")
						.children(
							Icon(h, LoaderCircle, "size-20 animate-spin text-primary"),
							h.span.children("Loading Interactive Map"),
						),
				),
		)
