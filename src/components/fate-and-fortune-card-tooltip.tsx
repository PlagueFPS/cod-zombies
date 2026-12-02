import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Option, Predicate } from "effect"
import { FateAndFortuneRarityBadge, FateAndFortuneTypeBadge } from "@/components/custom-badges"
import IconImage from "@/components/icon-image"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
	type FateAndFortuneCard,
	type FateAndFortuneCardKey,
	type FateAndFortuneCardRarity,
	type FateAndFortuneCardType,
	getFateAndFortuneCardByKey,
} from "@/data/fate-and-fortune-cards"
import { useIsMobile } from "@/hooks/use-mobile"
import { classTable } from "@/lib/class-table"

interface FateAndFortuneCardTooltipProps {
	cardKey: RegistryKeyInput<FateAndFortuneCardKey>
}

export default function FateAndFortuneCardTooltip({ cardKey }: FateAndFortuneCardTooltipProps) {
	const isMobile = useIsMobile(640)
	const card = getFateAndFortuneCardByKey(cardKey)

	if (Option.isNone(card)) {
		console.error(`Unable to render tooltip for fate and fortune card: ${cardKey}`)

		return "[MISSING_FATE_AND_FORTUNE_CARD]"
	}

	if (!isMobile)
		return (
			<HoverCard>
				<HoverCardTrigger className="group relative inline-flex cursor-default items-baseline justify-center align-baseline">
					<FateAndFortuneCardTrigger card={card.value} />
				</HoverCardTrigger>
				<HoverCardContent
					side="top"
					className={cn("w-sm p-0 text-brand-foreground shadow-xs", toneOf(card.value).frame)}
				>
					<FateAndFortuneCardTooltipContent card={card.value} />
				</HoverCardContent>
			</HoverCard>
		)

	return (
		<Popover>
			<PopoverTrigger className="group relative inline-flex cursor-default items-baseline justify-center align-baseline">
				<FateAndFortuneCardTrigger card={card.value} />
			</PopoverTrigger>
			<PopoverContent
				side="top"
				className={cn("w-sm p-0 text-brand-foreground shadow-xs", toneOf(card.value).frame)}
			>
				<FateAndFortuneCardTooltipContent card={card.value} />
			</PopoverContent>
		</Popover>
	)
}

const FateAndFortuneCardTooltipContent = ({ card }: { card: FateAndFortuneCard }) => {
	const rarity = Option.getOrUndefined(card.rarity)
	const tone = toneOf(card)

	return (
		<div className={cn("relative flex w-full flex-col rounded-lg px-4 py-2", tone.surface)}>
			{Predicate.isNotNullish(rarity) && Predicate.isTruthy(rarity) ? (
				<FateAndFortuneRarityBadge rarity={rarity} className="absolute top-4 left-4" />
			) : (
				<FateAndFortuneTypeBadge type={card.type} className="absolute top-4 left-4" />
			)}
			{card.type === "Fortune" ? (
				<FateAndFortuneTypeBadge type={card.type} className="absolute top-4 right-4" />
			) : null}
			<div className="relative flex items-center justify-center">
				<div className="absolute top-0 right-0 bottom-0 left-0 z-9 mx-auto w-20 rounded-full" />
				<IconImage
					featuredImage={card.image}
					alt={`${card.title} Image`}
					width={96}
					height={96}
					sizes="96px"
					className="relative z-10 h-24 w-auto p-2"
				/>
			</div>
			<div className="relative z-10 -mt-3">
				<div className={cn("px-4 text-center text-lg font-bold", tone.text)}>{card.title}</div>
				<div className="mt-6 pb-8">
					<div className={cn("text-center text-sm", tone.text)}>{card.description}</div>
				</div>
			</div>
		</div>
	)
}

const FateAndFortuneCardTrigger = ({ card }: { card: FateAndFortuneCard }) => (
	<span className="group relative inline-flex cursor-default items-baseline justify-center gap-1 align-baseline">
		<IconImage
			featuredImage={card.image}
			alt={`${card.title} Image`}
			width={28}
			height={28}
			sizes="96px"
			className="my-auto h-[1.45em] w-auto"
		/>
		<span
			className={cn(
				"text-center underline decoration-dotted underline-offset-4 group-hover:no-underline",
				toneOf(card).text,
			)}
		>
			{card.title}
		</span>
	</span>
)

interface Tone {
	readonly surface?: string
	readonly text: string
	readonly frame: string
}

/** Fate cards have no rarity, so their type picks the tone. */
const typeTone = classTable({
	Fate: {
		surface: "bg-gobblegum-time-based",
		text: "text-tier-uncommon-foreground decoration-tier-uncommon",
		frame: "shadow-tier-uncommon ring-tier-uncommon/30",
	},
	Fortune: { text: "text-brand-foreground decoration-brand", frame: "shadow-brand ring-brand/30" },
} satisfies Record<FateAndFortuneCardType, Tone>)

const rarityTone = classTable({
	Common: {
		surface: "bg-equipment",
		text: "text-tier-common-foreground decoration-tier-common",
		frame: "shadow-tier-common ring-tier-common/30",
	},
	Rare: {
		surface: "bg-gobblegum-rare",
		text: "text-tier-rare-foreground decoration-tier-rare",
		frame: "shadow-tier-rare ring-tier-rare/30",
	},
	Legendary: {
		surface: "bg-gobblegum-epic",
		text: "text-tier-epic-foreground decoration-tier-epic",
		frame: "shadow-tier-epic ring-tier-epic/30",
	},
	Epic: {
		surface: "bg-gobblegum-legendary",
		text: "text-tier-legendary-foreground decoration-tier-legendary",
		frame: "shadow-tier-legendary ring-tier-legendary/30",
	},
} satisfies Record<FateAndFortuneCardRarity, Tone>)

const toneOf = (card: FateAndFortuneCard): Tone =>
	Option.match(card.rarity, {
		onNone: () => typeTone[card.type],
		onSome: rarity => rarityTone[rarity],
	})
