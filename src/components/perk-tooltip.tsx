import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { Option } from "effect"
import { AugmentSections } from "@/components/augment-tooltip"
import { GuideTooltip } from "@/components/guide-tooltip"
import {
	TooltipCard,
	TooltipEyebrow,
	TooltipSection,
	TooltipStrip,
	TooltipText,
} from "@/components/tooltip-card"
import { getPerkByKey, type Perk, type PerkKey } from "@/data/perks"

interface PerkTooltipProps {
	perkKey: RegistryKeyInput<PerkKey>
	game?: RegistryKeyInput<GameKey> | undefined
}

export default function PerkTooltip({ perkKey, game }: PerkTooltipProps) {
	const perk = getPerkByKey(perkKey, game)

	if (Option.isNone(perk)) {
		console.error(`Unable to render tooltip for perk: ${perkKey}`)

		return "[MISSING_PERK]"
	}

	return (
		<GuideTooltip title={perk.value.title} image={perk.value.image}>
			<PerkTooltipContent perk={perk.value} game={game} />
		</GuideTooltip>
	)
}

const PerkTooltipContent = ({
	perk,
	game,
}: {
	perk: Perk
	game?: RegistryKeyInput<GameKey> | undefined
}) => (
	<TooltipCard>
		<TooltipStrip
			image={perk.image}
			alt={`${perk.title} Image`}
			title={perk.title}
			tone="border-brand/25 bg-brand/10"
			eyebrow={
				<TooltipEyebrow
					items={[{ label: "Perk", className: "text-brand-700 dark:text-brand-500" }]}
				/>
			}
		/>
		<TooltipText>{perk.description}</TooltipText>
		{Option.match(perk.modifier, {
			onNone: () => null,
			onSome: modifier => (
				<TooltipSection label="Modifier" labelClassName="text-brand-700 dark:text-brand-500">
					<p className="text-[13px] leading-5 text-foreground/80">{modifier}</p>
				</TooltipSection>
			),
		})}
		<AugmentSections augments={perk.augments} game={game} />
	</TooltipCard>
)
