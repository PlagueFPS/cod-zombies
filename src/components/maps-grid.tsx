import type { InteractiveMapSummary } from "@/data/interactive-map"
import { Array as Arr, Option } from "effect"
import { EmptyGrid } from "@/components/empty-grid"
import { MapPreviewCard } from "@/components/map-preview-card"
import { useIsMobile } from "@/hooks/use-mobile"
import { decodeInteractiveMap, type EncodedInteractiveMap } from "@/utils/rsc-wire"

interface IMapsGrid {
	maps: EncodedInteractiveMap[]
	summaries: Record<string, InteractiveMapSummary>
}

export function MapsGrid({ maps, summaries }: IMapsGrid) {
	const isMobile = useIsMobile()

	return (
		<div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{maps.length > 0 ? (
				Arr.map(maps, (map, index) => (
					<MapPreviewCard
						key={map.id}
						map={decodeInteractiveMap(map)}
						summary={Option.fromNullishOr(summaries[map.id])}
						priority={!isMobile ? index <= 2 : index === 0}
					/>
				))
			) : (
				<EmptyGrid className="col-span-4" type="Map" />
			)}
		</div>
	)
}
