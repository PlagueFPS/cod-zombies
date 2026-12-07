import type { InteractiveMapSummary } from "@/data/interactive-map"
import type {
	EncodedInteractiveMap,
	EncodedMapEntry,
	EncodedRelic,
	EncodedSideQuest,
	EncodedZombie,
} from "@/utils/rsc-wire"
import { GridSection } from "@/components/grid-section"
import {
	HomeBestiaryPreviewGrid,
	HomeMapsPreviewGrid,
	HomeQuestPreviewGrid,
	HomeRelicsPreviewGrid,
} from "@/components/home-preview-grids"

export function MainQuestsSection({ quests }: { quests: EncodedMapEntry[] }) {
	return (
		<GridSection title="Main Quests" className="gap-6" viewAllHref="/main-quests">
			<div className="flex flex-col gap-6">
				<p className="-mt-4 text-muted-foreground sm:text-lg">
					Discover the main story told within the mode.
				</p>
				<HomeQuestPreviewGrid quests={quests} />
			</div>
		</GridSection>
	)
}

export function SideQuestsSection({ quests }: { quests: EncodedSideQuest[] }) {
	return (
		<GridSection title="Side Quests" className="gap-6" viewAllHref="/side-quests">
			<div className="flex flex-col gap-6">
				<p className="-mt-4 text-muted-foreground sm:text-lg">
					Discover the hidden secrets and rewards beyond the main story.
				</p>
				<HomeQuestPreviewGrid quests={quests} />
			</div>
		</GridSection>
	)
}

export function RelicsSection({ relics }: { relics: EncodedRelic[] }) {
	return (
		<GridSection title="Cursed Relics" className="gap-6" viewAllHref="/relics">
			<div className="flex flex-col gap-6">
				<p className="-mt-4 text-muted-foreground sm:text-lg">
					Learn how to unlock all discovered relics hidden within the Cursed mode.
				</p>
				<HomeRelicsPreviewGrid relics={relics} />
			</div>
		</GridSection>
	)
}

export function BestiarySection({ zombies }: { zombies: EncodedZombie[] }) {
	return (
		<GridSection title="Bestiary" className="gap-6" viewAllHref="/bestiary">
			<div className="flex flex-col gap-6">
				<p className="-mt-4 text-muted-foreground sm:text-lg">
					Discover the weaknesses, behavior, and strategies for defeating all enemy types within the
					mode.
				</p>
				<HomeBestiaryPreviewGrid zombies={zombies} />
			</div>
		</GridSection>
	)
}

export function MapsSection({
	maps,
	summaries,
}: {
	maps: EncodedInteractiveMap[]
	summaries: Record<string, InteractiveMapSummary>
}) {
	return (
		<GridSection
			title="Interactive Maps"
			className="gap-6"
			viewAllHref="/maps"
			mobileTitleSize="md"
		>
			<div className="flex flex-col gap-6">
				<p className="-mt-4 text-muted-foreground sm:text-lg">
					Browse our collection of interactive maps showcasing key spawn points, locations, and
					more.
				</p>
				<HomeMapsPreviewGrid maps={maps} summaries={summaries} />
			</div>
		</GridSection>
	)
}
