import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { Option } from "effect"
import { AugmentSections } from "@/components/augment-tooltip"
import { GuideTooltip } from "@/components/guide-tooltip"
import { TooltipCard, TooltipEyebrow, TooltipStrip, TooltipText } from "@/components/tooltip-card"
import {
	type FieldUpgrade,
	type FieldUpgradeKey,
	getFieldUpgradeByKey,
} from "@/data/field-upgrades"

interface FieldUpgradeTooltipProps {
	fieldUpgradeKey: RegistryKeyInput<FieldUpgradeKey>
	game?: RegistryKeyInput<GameKey> | undefined
}

export default function FieldUpgradeTooltip({ fieldUpgradeKey, game }: FieldUpgradeTooltipProps) {
	const fieldUpgrade = getFieldUpgradeByKey(fieldUpgradeKey, game)

	if (Option.isNone(fieldUpgrade)) {
		console.error(`Unable to render tooltip for field upgrade: ${fieldUpgradeKey}`)

		return "[MISSING_FIELD_UPGRADE]"
	}

	return (
		<GuideTooltip title={fieldUpgrade.value.title} image={fieldUpgrade.value.image}>
			<FieldUpgradeTooltipContent fieldUpgrade={fieldUpgrade.value} game={game} />
		</GuideTooltip>
	)
}

const FieldUpgradeTooltipContent = ({
	fieldUpgrade,
	game,
}: {
	fieldUpgrade: FieldUpgrade
	game?: RegistryKeyInput<GameKey> | undefined
}) => (
	<TooltipCard>
		<TooltipStrip
			image={fieldUpgrade.image}
			alt={`${fieldUpgrade.title} Image`}
			title={fieldUpgrade.title}
			tone="border-brand/25 bg-brand/10"
			eyebrow={
				<TooltipEyebrow
					items={[{ label: "Field upgrade", className: "text-brand-700 dark:text-brand-500" }]}
				/>
			}
		/>
		<TooltipText>{fieldUpgrade.description}</TooltipText>
		<AugmentSections augments={fieldUpgrade.augments} game={game} />
	</TooltipCard>
)
