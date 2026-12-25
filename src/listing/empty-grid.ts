import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { String as Str } from "effect"
import { Book, Brain, Map, Stone } from "lucide"
import { Icon } from "@/components/icons/icon"
import { buttonClass } from "@/components/ui/button"
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty"

const icons = { Quest: Book, Zombie: Brain, Relic: Stone, Map }

export type GridKind = keyof typeof icons

interface EmptyGridOptions {
	readonly kind: GridKind
	/** The listing without filters, sort or page. Left out when none is set. */
	readonly clearHref?: string | undefined
}

export const EmptyGrid = <M>(h: Html.H<M>, { kind, clearHref }: EmptyGridOptions) =>
	Empty(h, { class: cn("col-span-4") }).children(
		EmptyHeader(h).children(
			EmptyMedia(h, { class: cn("text-primary") }).children(Icon(h, icons[kind])),
			EmptyTitle(h).children(`No ${kind}s Found`),
			EmptyDescription(h).children(
				`No ${Str.toLowerCase(kind)}s match the selected filters. Clear the filters or try different ones.`,
			),
		),
		clearHref !== undefined &&
			EmptyContent(h).children(
				h.a
					.class(buttonClass({ variant: "outline", size: "sm" }))
					.attr("href", clearHref)
					.children("Clear filters"),
			),
	)
