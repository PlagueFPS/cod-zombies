import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { Option } from "effect"
import { AugmentSections } from "@/components/augment-tooltip"
import { GuideTooltip } from "@/components/guide-tooltip"
import IconImage from "@/components/icon-image"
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
		<GuideTooltip label={perk.value.title} trigger={<PerkTrigger perk={perk.value} />}>
			<PerkTooltipContent perk={perk.value} game={game} />
		</GuideTooltip>
	)
}

const PerkTrigger = ({ perk }: { perk: Perk }) => (
	<span className="inline-flex items-baseline justify-center gap-0.5">
		<IconImage
			featuredImage={perk.image}
			alt={`${perk.title} Image`}
			width={24}
			height={24}
			sizes="64px"
			className="my-auto h-[1.35em] w-auto"
		/>
		<span className="text-center text-tooltip-foreground underline decoration-tooltip-foreground decoration-dotted underline-offset-4 group-hover:no-underline">
			{perk.title}
		</span>
	</span>
)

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
