import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Option } from "effect"
import { GuideTooltip } from "@/components/guide-tooltip"
import IconImage from "@/components/icon-image"
import {
	type EyebrowItem,
	TooltipBanner,
	TooltipCard,
	TooltipEyebrow,
	TooltipHeading,
	TooltipText,
} from "@/components/tooltip-card"
import {
	type FateAndFortuneCard,
	type FateAndFortuneCardKey,
	type FateAndFortuneCardRarity,
	type FateAndFortuneCardType,
	getFateAndFortuneCardByKey,
} from "@/data/fate-and-fortune-cards"
import { classTable } from "@/lib/class-table"

interface FateAndFortuneCardTooltipProps {
	cardKey: RegistryKeyInput<FateAndFortuneCardKey>
}

export default function FateAndFortuneCardTooltip({ cardKey }: FateAndFortuneCardTooltipProps) {
	const card = getFateAndFortuneCardByKey(cardKey)

	if (Option.isNone(card)) {
		console.error(`Unable to render tooltip for fate and fortune card: ${cardKey}`)

		return "[MISSING_FATE_AND_FORTUNE_CARD]"
	}

	return (
		<GuideTooltip
			label={card.value.title}
			trigger={<FateAndFortuneCardTrigger card={card.value} />}
			variant="inline"
		>
			<FateAndFortuneCardTooltipContent card={card.value} />
		</GuideTooltip>
	)
}

const FateAndFortuneCardTooltipContent = ({ card }: { card: FateAndFortuneCard }) => {
	const tone = toneOf(card)

	// A Fortune card leads with its rarity; a Fate card has none, so its type stands alone.
	const eyebrow: ReadonlyArray<EyebrowItem> = Option.match(card.rarity, {
		onNone: () => [{ label: card.type, className: typeTone[card.type].text }],
		onSome: rarity => [
			{ label: rarity, className: rarityTone[rarity].text },
			{ label: card.type, className: typeTone[card.type].text },
		],
	})

	return (
		<TooltipCard>
			<TooltipBanner image={card.image} alt={`${card.title} Image`} glow={tone.glow} />
			<TooltipHeading title={card.title} eyebrow={<TooltipEyebrow items={eyebrow} />} />
			<TooltipText>{card.description}</TooltipText>
		</TooltipCard>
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
	readonly text: string
	/** The banner's glow. */
	readonly glow: string
}

/** Fate cards have no rarity, so their type picks the tone. */
const typeTone = classTable({
	Fate: {
		text: "text-tier-uncommon-foreground decoration-tier-uncommon",
		glow: "from-tier-uncommon/25",
	},
	Fortune: { text: "text-brand-foreground decoration-brand", glow: "from-brand/25" },
} satisfies Record<FateAndFortuneCardType, Tone>)

const rarityTone = classTable({
	Common: {
		text: "text-tier-common-foreground decoration-tier-common",
		glow: "from-tier-common/25",
	},
	Rare: {
		text: "text-tier-rare-foreground decoration-tier-rare",
		glow: "from-tier-rare/25",
	},
	Legendary: {
		text: "text-tier-epic-foreground decoration-tier-epic",
		glow: "from-tier-epic/25",
	},
	Epic: {
		text: "text-tier-legendary-foreground decoration-tier-legendary",
		glow: "from-tier-legendary/25",
	},
} satisfies Record<FateAndFortuneCardRarity, Tone>)

const toneOf = (card: FateAndFortuneCard): Tone =>
	Option.match(card.rarity, {
		onNone: () => typeTone[card.type],
		onSome: rarity => rarityTone[rarity],
	})
