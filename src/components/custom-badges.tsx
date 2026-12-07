import type { Augment } from "@/data/augments"
import type { ElixirRarity } from "@/data/elixirs"
import type {
	FateAndFortuneCardRarity,
	FateAndFortuneCardType,
} from "@/data/fate-and-fortune-cards"
import type { GobblegumRarity, GobblegumType } from "@/data/gobblegum"
import type { MainQuestDifficulty } from "@/data/maps"
import type { RelicType } from "@/data/relics"
import type { ZombieAttack } from "@/data/zombie-attacks"
import type { Zombie } from "@/data/zombies"
import type { MarkerCategory } from "@/map-configs/markers"
import type { ContentState, TimeRange } from "@/types/data"
import { cn } from "cn"
import { ClockIcon } from "lucide-react"
import { Badge, type BadgeTone } from "@/components/ui/badge"
import { formatEstimatedTimeMidpoint } from "@/utils/shared-functions"

interface CustomBadgeProps {
	className?: string
	children?: React.ReactNode
}

export const NewBadge = ({ className }: CustomBadgeProps) => (
	<Badge tone="success" className={className}>
		New
	</Badge>
)

export const ComingSoonBadge = ({ className }: CustomBadgeProps) => (
	<Badge tone="info" className={className}>
		Coming Soon
	</Badge>
)

const statusTagTone = {
	New: "tag-success",
	"Coming Soon": "tag-info",
} satisfies Record<ContentState, `tag-${string}`>

/** A listing card's New / Coming Soon flag: a square-cornered tinted tag, not a pill. */
export const StatusTag = ({ className, state }: CustomBadgeProps & { state: ContentState }) => (
	<span
		className={cn(
			"inline-flex h-5 shrink-0 items-center rounded-[4px] px-1.5 text-[11px] font-semibold tracking-[0.05em] whitespace-nowrap uppercase",
			statusTagTone[state],
			className,
		)}
	>
		{state}
	</span>
)

const difficultyTone = {
	Easy: "threat-low",
	Medium: "threat-medium",
	Hard: "threat-high",
	"Very Hard": "threat-extreme",
} satisfies Record<MainQuestDifficulty, BadgeTone>

export const DifficultyBadge = ({
	className,
	difficulty,
}: CustomBadgeProps & { difficulty: MainQuestDifficulty }) => (
	<Badge tone={difficultyTone[difficulty]} className={className}>
		{difficulty}
	</Badge>
)

export const EstimatedTimeBadge = ({
	className,
	timeRange,
}: CustomBadgeProps & { timeRange: TimeRange }) => (
	<Badge tone="brand" className={cn("gap-0.5", className)}>
		<ClockIcon className="size-3.5" />
		{formatEstimatedTimeMidpoint(timeRange)}
	</Badge>
)

const typeTone = {
	Normal: "threat-low",
	Grim: "threat-low",
	Special: "threat-medium",
	Sinister: "threat-medium",
	Elite: "threat-high",
	Wicked: "threat-high",
	Boss: "threat-extreme",
	Major: "major-augment",
	Minor: "brand",
} satisfies Record<Zombie["type"] | Augment["type"] | RelicType, BadgeTone>

export const TypeBadge = ({
	className,
	type,
}: CustomBadgeProps & { type: Zombie["type"] | Augment["type"] | RelicType }) => (
	<Badge tone={typeTone[type]} className={className}>
		{type}
	</Badge>
)

const markerTone = {
	general: "marker-general",
	equipment: "marker-equipment",
	upgrades: "marker-upgrades",
	objectives: "marker-objectives",
	transportation: "marker-transportation",
	intel: "marker-intel",
} satisfies Record<MarkerCategory, BadgeTone>

export const MarkerBadge = ({
	className,
	category,
	children,
}: CustomBadgeProps & { category: MarkerCategory }) => (
	<Badge tone={markerTone[category]} className={className}>
		{children}
	</Badge>
)

const gumTypeTone = {
	"Time-Based": "gum-time-based",
	"Round-Based": "gum-round-based",
	Immediate: "gum-immediate",
	"Player-Activated": "gum-player-activated",
	Instant: "brand",
	Conditional: "brand",
} satisfies Record<GobblegumType, BadgeTone>

/** `null` defers to the gum's type tone. */
const gumRarityTone = {
	Classic: null,
	Mega: null,
	"Rare-Mega": null,
	"Ultra-Rare Mega": null,
	Rare: "tier-rare",
	Epic: "tier-epic",
	Legendary: "tier-legendary",
	Ultra: "tier-ultra",
} satisfies Record<GobblegumRarity, BadgeTone | null>

export const RarityBadge = ({
	className,
	rarity,
	type,
	children,
}: CustomBadgeProps & { rarity: GobblegumRarity; type: GobblegumType }) => (
	<Badge tone={gumRarityTone[rarity] ?? gumTypeTone[type]} className={className}>
		{children}
	</Badge>
)

const rangeTone = {
	Short: "threat-low",
	Medium: "threat-medium",
	Long: "threat-extreme",
} satisfies Record<ZombieAttack["range"], BadgeTone>

export const RangeBadge = ({
	className,
	range,
}: CustomBadgeProps & { range: ZombieAttack["range"] }) => (
	<Badge tone={rangeTone[range]} className={className}>
		Range: {range}
	</Badge>
)

/** The games color these rarities out of name order: Legendary is purple and Epic is orange. */
const cardRarityTone = {
	Common: "tier-common",
	Rare: "tier-rare",
	Legendary: "tier-epic",
	Epic: "tier-legendary",
} satisfies Record<FateAndFortuneCardRarity, BadgeTone>

const elixirRarityTone = {
	Classic: "tier-uncommon",
	...cardRarityTone,
} satisfies Record<ElixirRarity, BadgeTone>

export const ElixirRarityBadge = ({
	className,
	rarity,
}: CustomBadgeProps & { rarity: ElixirRarity }) => (
	<Badge tone={elixirRarityTone[rarity]} className={className}>
		{rarity}
	</Badge>
)

const cardTypeTone = {
	Fate: "tier-uncommon",
	Fortune: "brand",
} satisfies Record<FateAndFortuneCardType, BadgeTone>

export const FateAndFortuneTypeBadge = ({
	className,
	type,
}: CustomBadgeProps & { type: FateAndFortuneCardType }) => (
	<Badge tone={cardTypeTone[type]} className={className}>
		{type}
	</Badge>
)

export const FateAndFortuneRarityBadge = ({
	className,
	rarity,
}: CustomBadgeProps & { rarity: FateAndFortuneCardRarity }) => (
	<Badge tone={cardRarityTone[rarity]} className={className}>
		{rarity}
	</Badge>
)
