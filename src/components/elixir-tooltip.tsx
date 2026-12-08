import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Option } from "effect"
import { GuideTooltip } from "@/components/guide-tooltip"
import IconImage from "@/components/icon-image"
import { TooltipEyebrow } from "@/components/tooltip-eyebrow"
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
			className={cn("p-0 text-brand-foreground shadow-xs", rarityTone[elixir.value.rarity].frame)}
		>
			<ElixirTooltipContent elixir={elixir.value} />
		</GuideTooltip>
	)
}

const ElixirTooltipContent = ({ elixir }: { elixir: Elixir }) => (
	<div
		className={cn(
			"relative flex w-full flex-col rounded-lg px-4 pt-2 pb-5",
			rarityTone[elixir.rarity].surface,
		)}
	>
		<div className="relative flex items-center justify-center">
			<IconImage
				featuredImage={elixir.image}
				alt={`${elixir.title} Image`}
				width={96}
				height={96}
				sizes="96px"
				className="relative z-10 h-24 w-auto p-2"
			/>
		</div>
		<div className="relative z-10 flex flex-col items-center gap-1">
			<TooltipEyebrow
				items={[{ label: elixir.rarity, className: rarityTone[elixir.rarity].text }]}
			/>
			<div className={cn("px-4 text-center text-lg font-bold", rarityTone[elixir.rarity].text)}>
				{elixir.title}
			</div>
		</div>
		<p className={cn("mt-3 text-center text-sm", rarityTone[elixir.rarity].text)}>
			{elixir.description}
		</p>
	</div>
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
		surface: "bg-gobblegum-time-based",
		text: "text-tier-uncommon-foreground decoration-tier-uncommon",
		frame: "shadow-tier-uncommon ring-tier-uncommon/30",
	},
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
} satisfies Record<ElixirRarity, { surface: string; text: string; frame: string }>)
