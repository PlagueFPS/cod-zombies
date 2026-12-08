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

/** Tint and text color per category, at the strength of the status tags' tints. */
const markerTagTone = {
	general: "bg-marker-general/15 text-marker-general-foreground dark:bg-marker-general/20",
	equipment: "bg-marker-equipment/15 text-marker-equipment-foreground dark:bg-marker-equipment/20",
	upgrades: "bg-marker-upgrades/15 text-marker-upgrades-foreground dark:bg-marker-upgrades/20",
	objectives:
		"bg-marker-objectives/15 text-marker-objectives-foreground dark:bg-marker-objectives/20",
	transportation:
		"bg-marker-transportation/15 text-marker-transportation-foreground dark:bg-marker-transportation/20",
	intel: "bg-marker-intel/15 text-marker-intel-foreground dark:bg-marker-intel/20",
} satisfies Record<MarkerCategory, string>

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
