import type { ContentState } from "@/types/data"
import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { classTable } from "@/utils/class-table"

const statusTagTone = classTable({
	New: "tag-success",
	"Coming Soon": "tag-info",
} satisfies Record<ContentState, `tag-${string}`>)

/** The classes every tag shares. Each tag adds its tone. */
export const tagBaseClassName = cn(
	"inline-flex h-5 shrink-0 items-center rounded-[4px] px-1.5 text-[11px] font-semibold tracking-[0.05em] whitespace-nowrap uppercase",
)

export const StatusTag = <M>(
	h: Html.H<M>,
	{ state, class: className }: Styled & { readonly state: ContentState },
) => h.span.class(cn(tagBaseClassName, statusTagTone[state], className)).children(state)
