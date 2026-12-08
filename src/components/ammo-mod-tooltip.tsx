import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { Option } from "effect"
import { AugmentSections } from "@/components/augment-tooltip"
import { GuideTooltip } from "@/components/guide-tooltip"
import { TooltipCard, TooltipEyebrow, TooltipStrip, TooltipText } from "@/components/tooltip-card"
import { type AmmoMod, type AmmoModKey, getAmmoModByKey } from "@/data/ammo-mods"

interface AmmoModTooltipProps {
	ammoModKey: RegistryKeyInput<AmmoModKey>
	game?: RegistryKeyInput<GameKey> | undefined
}

export default function AmmoModTooltip({ ammoModKey, game }: AmmoModTooltipProps) {
	const ammoMod = getAmmoModByKey(ammoModKey, game)

	if (Option.isNone(ammoMod)) {
		console.error(`Unable to render tooltip for ammo mod: ${ammoModKey}`)

		return "[MISSING_AMMO_MOD]"
	}

	return (
		<GuideTooltip title={ammoMod.value.title} image={ammoMod.value.image}>
			<AmmoModTooltipContent ammoMod={ammoMod.value} game={game} />
		</GuideTooltip>
	)
}

const AmmoModTooltipContent = ({
	ammoMod,
	game,
}: {
	ammoMod: AmmoMod
	game?: RegistryKeyInput<GameKey> | undefined
}) => (
	<TooltipCard>
		<TooltipStrip
			image={ammoMod.image}
			alt={`${ammoMod.title} Image`}
			title={ammoMod.title}
			tone="border-brand/25 bg-brand/10"
			eyebrow={
				<TooltipEyebrow
					items={[{ label: "Ammo mod", className: "text-brand-700 dark:text-brand-500" }]}
				/>
			}
		/>
		<TooltipText>{ammoMod.description}</TooltipText>
		<AugmentSections augments={ammoMod.augments} game={game} />
	</TooltipCard>
)
