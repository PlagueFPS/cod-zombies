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
import { type Elixir, type ElixirKey, type ElixirRarity, getElixirByKey } from "@/data/elixirs"
import { classTable } from "@/lib/class-table"

interface ElixirTooltipProps {
	elixirKey: RegistryKeyInput<ElixirKey>
}

export default function ElixirTooltip({ elixirKey }: ElixirTooltipProps) {
	const elixir = getElixirByKey(elixirKey)

	if (Option.isNone(elixir)) {
		console.error(`Unable to render tooltip for elixir: ${elixirKey}`)

		return "[MISSING_ELIXIR]"
	}

	return (
		<GuideTooltip
			label={elixir.value.title}
			trigger={<ElixirTrigger elixir={elixir.value} />}
			variant="inline"
		>
			<ElixirTooltipContent elixir={elixir.value} />
		</GuideTooltip>
	)
}

const ElixirTooltipContent = ({ elixir }: { elixir: Elixir }) => (
	<TooltipCard>
		<TooltipBanner
			image={elixir.image}
			alt={`${elixir.title} Image`}
			glow={rarityTone[elixir.rarity].glow}
		/>
		<TooltipHeading
			title={elixir.title}
			eyebrow={
				<TooltipEyebrow
					items={[
						{ label: elixir.rarity, className: rarityTone[elixir.rarity].text },
						{ label: "Elixir", className: rarityTone[elixir.rarity].text },
					]}
				/>
			}
		/>
		<TooltipText>{elixir.description}</TooltipText>
	</TooltipCard>
)

const ElixirTrigger = ({ elixir }: { elixir: Elixir }) => (
	<span className="group relative inline-flex cursor-default items-baseline justify-center align-baseline">
		<IconImage
			featuredImage={elixir.image}
			alt={`${elixir.title} Image`}
			width={28}
			height={28}
			sizes="96px"
			className="my-auto h-[1.45em] w-auto"
		/>
		<span
			className={cn(
				"text-center underline decoration-dotted underline-offset-4 group-hover:no-underline",
				rarityTone[elixir.rarity].text,
			)}
		>
			{elixir.title}
		</span>
	</span>
)

const rarityTone = classTable({
	Classic: {
		text: "text-tier-uncommon-foreground decoration-tier-uncommon",
		glow: "from-tier-uncommon/25",
	},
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
} satisfies Record<ElixirRarity, { text: string; glow: string }>)
