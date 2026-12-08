import type { MarkerCategory } from "@/map-configs/markers"
import { cn } from "cn"
import { capitalize } from "@/utils/shared-functions"

/** The colors the interactive map uses for each marker category. */
export const markerSwatchColor = {
	general: "bg-marker-general",
	equipment: "bg-marker-equipment",
	upgrades: "bg-marker-upgrades",
	objectives: "bg-marker-objectives",
	transportation: "bg-marker-transportation",
	intel: "bg-marker-intel",
} satisfies Record<MarkerCategory, string>

const markerLabelTone = {
	general: "text-marker-general-foreground",
	equipment: "text-marker-equipment-foreground",
	upgrades: "text-marker-upgrades-foreground",
	objectives: "text-marker-objectives-foreground",
	transportation: "text-marker-transportation-foreground",
	intel: "text-marker-intel-foreground",
} satisfies Record<MarkerCategory, string>

/** A marker's category as a square swatch and an uppercase label, like the map card's legend. */
export function MarkerCategoryLabel({
	category,
	className,
}: {
	category: MarkerCategory
	className?: string | undefined
}) {
	return (
		<span
			className={cn(
				"inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase",
				markerLabelTone[category],
				className,
			)}
		>
			<span aria-hidden className={cn("size-2 rounded-[2px]", markerSwatchColor[category])} />
			{capitalize(category)}
		</span>
	)
}
