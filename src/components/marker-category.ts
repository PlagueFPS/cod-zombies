import type { MarkerCategory } from "@/data/map-configs/markers"
import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { tagBaseClassName } from "@/components/custom-badges"
import { classTable } from "@/utils/class-table"

export const markerSwatchColor = classTable({
	general: "bg-marker-general",
	equipment: "bg-marker-equipment",
	upgrades: "bg-marker-upgrades",
	objectives: "bg-marker-objectives",
	transportation: "bg-marker-transportation",
	intel: "bg-marker-intel",
} satisfies Record<MarkerCategory, string>)

const markerTagTone = classTable({
	general: "tag-marker-general",
	equipment: "tag-marker-equipment",
	upgrades: "tag-marker-upgrades",
	objectives: "tag-marker-objectives",
	transportation: "tag-marker-transportation",
	intel: "tag-marker-intel",
} satisfies Record<MarkerCategory, `tag-${string}`>)

export const MarkerCategoryTag = <M>(
	h: Html.H<M>,
	{ category, class: className }: Styled & { readonly category: MarkerCategory },
) => h.span.class(cn(tagBaseClassName, markerTagTone[category], className)).children(category)
