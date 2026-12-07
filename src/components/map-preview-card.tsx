import type { InteractiveMap, InteractiveMapSummary } from "@/data/interactive-map"
import type { MarkerCategory } from "@/map-configs/markers"
import type { PreviewCard } from "@/types/preview-card"
import { cn } from "cn"
import { Array as Arr, Option, Predicate } from "effect"
import { ArrowRightIcon, LayersIcon, MapPinIcon } from "lucide-react"
import { FeaturedImage } from "@/components/featured-image"
import { ListingCard } from "@/components/listing-card"
import { getGameByKey } from "@/data/games"
import { capitalize } from "@/utils/shared-functions"

interface IMapPreviewCard extends PreviewCard {
	map: InteractiveMap
	/** Layer and marker counts. None for a Coming Soon map, whose contents are not final. */
	summary: Option.Option<InteractiveMapSummary>
}

/** The colors the interactive map uses for each marker category. */
const categoryColor = {
	general: "bg-marker-general",
	equipment: "bg-marker-equipment",
	upgrades: "bg-marker-upgrades",
	objectives: "bg-marker-objectives",
	transportation: "bg-marker-transportation",
	intel: "bg-marker-intel",
} satisfies Record<MarkerCategory, string>

/** One bar of the map's markers split by category, with a legend of every category. */
function CategoryBreakdown({ summary }: { summary: InteractiveMapSummary }) {
	return (
		<div className="flex flex-col gap-2">
			<div aria-hidden className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
				{Arr.map(summary.categories, ({ category, count }) => (
					<span key={category} className={categoryColor[category]} style={{ flexGrow: count }} />
				))}
			</div>
			<ul
				aria-label="Markers by category"
				className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground"
			>
				{Arr.map(summary.categories, ({ category, count }) => (
					<li key={category} className="inline-flex items-center gap-1.5 tabular-nums">
						<span aria-hidden className={cn("size-1.5 rounded-[2px]", categoryColor[category])} />
						{capitalize(category)} <span className="text-foreground/80">{count}</span>
					</li>
				))}
			</ul>
		</div>
	)
}

/** Stands in for the category bar while a map's markers are unknown: a striped "in progress" bar. */
function PendingBreakdown() {
	return (
		<div className="flex flex-col gap-2">
			<div
				aria-hidden
				className="h-1.5 rounded-full bg-[repeating-linear-gradient(-45deg,color-mix(in_oklab,var(--color-foreground)_22%,transparent)_0_4px,transparent_4px_8px)] ring-1 ring-foreground/10 ring-inset"
			/>
			<span className="text-xs text-muted-foreground">Markers revealed at launch</span>
		</div>
	)
}

export function MapPreviewCard({ map, summary, priority }: IMapPreviewCard) {
	// SAFETY: map.game is guaranteed to be a valid game key
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)
	const isComingSoon = Option.contains(map.state, "Coming Soon")

	const renderBody = () => {
		if (isComingSoon) return <PendingBreakdown />

		return Option.match(summary, {
			onNone: () => null,
			onSome: summary => <CategoryBreakdown summary={summary} />,
		})
	}

	const renderFooter = () => {
		if (isComingSoon) return <span>Map in progress</span>

		return (
			<>
				{Option.match(summary, {
					onNone: () => <span />,
					onSome: ({ layers, markers }) => (
						<span className="inline-flex items-center gap-3 tabular-nums">
							<span className="inline-flex items-center gap-1.5">
								<LayersIcon aria-hidden className="size-3.5" />
								{layers} {layers === 1 ? "layer" : "layers"}
							</span>
							<span className="inline-flex items-center gap-1.5">
								<MapPinIcon aria-hidden className="size-3.5" />
								{markers} markers
							</span>
						</span>
					),
				})}
				<span className="inline-flex items-center gap-1 font-medium text-brand-600 dark:text-brand-500">
					Open map
					<ArrowRightIcon
						aria-hidden
						className="size-3.5 transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-0.5"
					/>
				</span>
			</>
		)
	}

	return (
		<ListingCard
			to="/maps/$mapId"
			params={{ mapId: map.id }}
			aria-label={`View ${map.title} interactive map`}
			state={map.state}
			game={game.title}
			image={map.image}
			media={
				<FeaturedImage
					featuredImage={map.image}
					alt={`${map.title} interactive map`}
					sizes="420px"
					width={418}
					height={300}
					loading={
						Predicate.isNotNullish(priority) && Predicate.isTruthy(priority) ? "eager" : "lazy"
					}
					className="aspect-[418/240] rounded-md object-cover"
				/>
			}
			title={<h3 className="text-xl leading-snug font-medium">{map.title} Map</h3>}
			footer={renderFooter()}
		>
			{renderBody()}
		</ListingCard>
	)
}
