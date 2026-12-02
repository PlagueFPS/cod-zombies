import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Option } from "effect"
import { RarityBadge } from "@/components/custom-badges"
import IconImage from "@/components/icon-image"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
	type Gobblegum,
	type GobblegumKey,
	type GobblegumRarity,
	type GobblegumType,
	getGobblegumByKey,
} from "@/data/gobblegum"
import { useIsMobile } from "@/hooks/use-mobile"
import { classTable } from "@/lib/class-table"

interface GobblegumTooltipProps {
	gobblegumKey: RegistryKeyInput<GobblegumKey>
	game?: RegistryKeyInput<GameKey> | undefined
}

export default function GobblegumTooltip({ gobblegumKey, game }: GobblegumTooltipProps) {
	const isMobile = useIsMobile(640)
	const gobblegum = getGobblegumByKey(gobblegumKey, game)

	if (Option.isNone(gobblegum)) {
		console.error(`Unable to render tooltip for gobblegum: ${gobblegumKey}`)

		return "[MISSING_GOBBLEGUM]"
	}

	if (!isMobile)
		return (
			<HoverCard>
				<HoverCardTrigger className="group relative cursor-default">
					<GobblegumTrigger gobblegum={gobblegum.value} />
				</HoverCardTrigger>
				<HoverCardContent
					side="top"
					className={cn(
						"w-sm border-brand/30 bg-background p-0 text-brand-foreground shadow-xs",
						toneOf(gobblegum.value).frame,
					)}
				>
					<GobblegumTooltipContent gobblegum={gobblegum.value} />
				</HoverCardContent>
			</HoverCard>
		)

	return (
		<Popover>
			<PopoverTrigger className="group relative cursor-default">
				<GobblegumTrigger gobblegum={gobblegum.value} />
			</PopoverTrigger>
			<PopoverContent
				side="top"
				className={cn(
					"w-sm border-brand/30 bg-background p-0 text-brand-foreground shadow-xs",
					toneOf(gobblegum.value).frame,
				)}
			>
				<GobblegumTooltipContent gobblegum={gobblegum.value} />
			</PopoverContent>
		</Popover>
	)
}

const GobblegumTrigger = ({ gobblegum }: { gobblegum: Gobblegum }) => (
	<span className="inline-flex items-baseline justify-center gap-0.5">
		<IconImage
			featuredImage={gobblegum.image}
			alt={`${gobblegum.title} Image`}
			width={24}
			height={24}
			sizes="64px"
			className="my-auto h-[1.35em] w-auto"
		/>
		<span
			className={cn(
				"text-center underline decoration-dotted underline-offset-4 group-hover:no-underline",
				toneOf(gobblegum).text,
			)}
		>
			{gobblegum.title}
		</span>
	</span>
)

const GobblegumTooltipContent = ({ gobblegum }: { gobblegum: Gobblegum }) => (
	<div
		className={cn("relative flex w-full flex-col rounded-lg px-4 py-2", toneOf(gobblegum).surface)}
	>
		<RarityBadge rarity={gobblegum.rarity} type={gobblegum.type} className="absolute top-4 left-4">
			{gobblegum.rarity}
		</RarityBadge>
		<RarityBadge rarity={gobblegum.rarity} type={gobblegum.type} className="absolute top-4 right-4">
			{gobblegum.type}
		</RarityBadge>
		<div className="relative flex items-center justify-center">
			<div className="absolute top-0 right-0 bottom-0 left-0 z-9 mx-auto w-20 rounded-full" />
			<IconImage
				featuredImage={gobblegum.image}
				alt={`${gobblegum.title} Image`}
				width={80}
				height={80}
				sizes="64px"
				className="relative z-10 h-20 w-auto p-2"
			/>
		</div>
		<div className="relative z-10 -mt-3">
			<div className={cn("px-4 text-center text-lg font-bold", toneOf(gobblegum).text)}>
				{gobblegum.title}
			</div>
			<div className="mt-6 pb-8">
				<div className={cn("text-center text-sm", toneOf(gobblegum).text)}>
					{gobblegum.description}
				</div>
			</div>
		</div>
	</div>
)

interface Tone {
	readonly surface?: string
	readonly text: string
	readonly frame: string
}

const brandTone: Tone = { text: "text-brand-foreground decoration-brand", frame: "shadow-brand" }

const typeTone = classTable({
	"Time-Based": {
		surface: "bg-gobblegum-time-based",
		text: "text-gum-time-based-foreground decoration-gum-time-based",
		frame: "shadow-gum-time-based ring-gum-time-based/30",
	},
	"Round-Based": {
		surface: "bg-gobblegum-round-based",
		text: "text-gum-round-based-foreground decoration-gum-round-based",
		frame: "shadow-gum-round-based ring-gum-round-based/30",
	},
	Immediate: {
		surface: "bg-gobblegum-immediate",
		text: "text-gum-immediate-foreground decoration-gum-immediate",
		frame: "shadow-gum-immediate ring-gum-immediate/30",
	},
	"Player-Activated": {
		surface: "bg-gobblegum-player-activated",
		text: "text-gum-player-activated-foreground decoration-gum-player-activated",
		frame: "shadow-gum-player-activated ring-gum-player-activated/30",
	},
	Instant: brandTone,
	Conditional: brandTone,
} satisfies Record<GobblegumType, Tone>)

/** `null` defers to the gum's type tone. */
const rarityTone = classTable({
	Classic: null,
	Mega: null,
	"Rare-Mega": null,
	"Ultra-Rare Mega": null,
	Rare: {
		surface: "bg-gobblegum-rare",
		text: "text-tier-rare-foreground decoration-tier-rare",
		frame: "shadow-tier-rare ring-tier-rare/30",
	},
	Epic: {
		surface: "bg-gobblegum-epic",
		text: "text-tier-epic-foreground decoration-tier-epic",
		frame: "shadow-tier-epic ring-tier-epic/30",
	},
	Legendary: {
		surface: "bg-gobblegum-legendary",
		text: "text-tier-legendary-foreground decoration-tier-legendary",
		frame: "shadow-tier-legendary ring-tier-legendary/30",
	},
	Ultra: {
		surface: "bg-gobblegum-ultra",
		text: "text-tier-ultra-foreground decoration-tier-ultra",
		frame: "shadow-tier-ultra ring-tier-ultra/30",
	},
} satisfies Record<GobblegumRarity, Tone | null>)

const toneOf = (gobblegum: Gobblegum): Tone =>
	rarityTone[gobblegum.rarity] ?? typeTone[gobblegum.type]
