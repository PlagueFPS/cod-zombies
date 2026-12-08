import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Option } from "effect"
import { GuideTooltip } from "@/components/guide-tooltip"
import IconImage from "@/components/icon-image"
import {
	TooltipBanner,
	TooltipCard,
	TooltipEyebrow,
	TooltipHeading,
	TooltipText,
} from "@/components/tooltip-card"
import {
	type Gobblegum,
	type GobblegumKey,
	type GobblegumRarity,
	type GobblegumType,
	getGobblegumByKey,
} from "@/data/gobblegum"
import { classTable } from "@/lib/class-table"

interface GobblegumTooltipProps {
	gobblegumKey: RegistryKeyInput<GobblegumKey>
	game?: RegistryKeyInput<GameKey> | undefined
}

export default function GobblegumTooltip({ gobblegumKey, game }: GobblegumTooltipProps) {
	const gobblegum = getGobblegumByKey(gobblegumKey, game)

	if (Option.isNone(gobblegum)) {
		console.error(`Unable to render tooltip for gobblegum: ${gobblegumKey}`)

		return "[MISSING_GOBBLEGUM]"
	}

	return (
		<GuideTooltip
			label={gobblegum.value.title}
			trigger={<GobblegumTrigger gobblegum={gobblegum.value} />}
		>
			<GobblegumTooltipContent gobblegum={gobblegum.value} />
		</GuideTooltip>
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

const GobblegumTooltipContent = ({ gobblegum }: { gobblegum: Gobblegum }) => {
	const tone = toneOf(gobblegum)

	return (
		<TooltipCard>
			<TooltipBanner image={gobblegum.image} alt={`${gobblegum.title} Image`} glow={tone.glow} />
			<TooltipHeading
				title={gobblegum.title}
				eyebrow={
					<TooltipEyebrow
						items={[
							{ label: gobblegum.rarity, className: tone.text },
							{ label: gobblegum.type, className: tone.text },
						]}
					/>
				}
			/>
			<TooltipText>{gobblegum.description}</TooltipText>
		</TooltipCard>
	)
}

interface Tone {
	readonly text: string
	/** The banner's glow. */
	readonly glow: string
}

const brandTone: Tone = { text: "text-brand-foreground decoration-brand", glow: "from-brand/25" }

const typeTone = classTable({
	"Time-Based": {
		text: "text-gum-time-based-foreground decoration-gum-time-based",
		glow: "from-gum-time-based/25",
	},
	"Round-Based": {
		text: "text-gum-round-based-foreground decoration-gum-round-based",
		glow: "from-gum-round-based/25",
	},
	Immediate: {
		text: "text-gum-immediate-foreground decoration-gum-immediate",
		glow: "from-gum-immediate/25",
	},
	"Player-Activated": {
		text: "text-gum-player-activated-foreground decoration-gum-player-activated",
		glow: "from-gum-player-activated/25",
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
		text: "text-tier-rare-foreground decoration-tier-rare",
		glow: "from-tier-rare/25",
	},
	Epic: {
		text: "text-tier-epic-foreground decoration-tier-epic",
		glow: "from-tier-epic/25",
	},
	Legendary: {
		text: "text-tier-legendary-foreground decoration-tier-legendary",
		glow: "from-tier-legendary/25",
	},
	Ultra: {
		text: "text-tier-ultra-foreground decoration-tier-ultra",
		glow: "from-tier-ultra/25",
	},
} satisfies Record<GobblegumRarity, Tone | null>)

const toneOf = (gobblegum: Gobblegum): Tone =>
	rarityTone[gobblegum.rarity] ?? typeTone[gobblegum.type]
