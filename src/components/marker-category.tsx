import type { MarkerCategory } from "@/map-configs/markers"
import { cn } from "cn"
import { tagBaseClassName } from "@/components/custom-badges"

/** The colors the interactive map uses for each marker category. */
export const markerSwatchColor = {
	general: "bg-marker-general",
	equipment: "bg-marker-equipment",
	upgrades: "bg-marker-upgrades",
	objectives: "bg-marker-objectives",
	transportation: "bg-marker-transportation",
	intel: "bg-marker-intel",
} satisfies Record<MarkerCategory, string>

/** Each category's tag tone: the status tags' tints in the category's hue. */
const markerTagTone = {
	general: "tag-marker-general",
	equipment: "tag-marker-equipment",
	upgrades: "tag-marker-upgrades",
	objectives: "tag-marker-objectives",
	transportation: "tag-marker-transportation",
	intel: "tag-marker-intel",
} satisfies Record<MarkerCategory, `tag-${string}`>

/** A marker's category as a tag, shaped like a listing card's status tag. Used in map popups. */
export function MarkerCategoryTag({
	category,
	className,
}: {
	category: MarkerCategory
	className?: string | undefined
}) {
	return (
		<span className={cn(tagBaseClassName, markerTagTone[category], className)}>{category}</span>
	)
}
