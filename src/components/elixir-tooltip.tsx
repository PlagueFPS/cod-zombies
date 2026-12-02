import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Option } from "effect"
import { ElixirRarityBadge } from "@/components/custom-badges"
import IconImage from "@/components/icon-image"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { type Elixir, type ElixirKey, type ElixirRarity, getElixirByKey } from "@/data/elixirs"
import { useIsMobile } from "@/hooks/use-mobile"
import { classTable } from "@/lib/class-table"

interface ElixirTooltipProps {
	elixirKey: RegistryKeyInput<ElixirKey>
}

export default function ElixirTooltip({ elixirKey }: ElixirTooltipProps) {
	const isMobile = useIsMobile(640)
	const elixir = getElixirByKey(elixirKey)

	if (Option.isNone(elixir)) {
		console.error(`Unable to render tooltip for elixir: ${elixirKey}`)

		return "[MISSING_ELIXIR]"
	}

	if (!isMobile)
		return (
			<HoverCard>
				<HoverCardTrigger className="group relative inline-flex cursor-default items-baseline justify-center align-baseline">
					<ElixirTrigger elixir={elixir.value} />
				</HoverCardTrigger>
				<HoverCardContent
					side="top"
					className={cn(
						"w-sm p-0 text-brand-foreground shadow-xs",
						rarityTone[elixir.value.rarity].frame,
					)}
				>
					<ElixirTooltipContent elixir={elixir.value} />
				</HoverCardContent>
			</HoverCard>
		)

	return (
		<Popover>
			<PopoverTrigger className="group relative inline-flex cursor-default items-baseline justify-center align-baseline">
				<ElixirTrigger elixir={elixir.value} />
			</PopoverTrigger>
			<PopoverContent
				side="top"
				className={cn(
					"w-sm p-0 text-brand-foreground shadow-xs",
					rarityTone[elixir.value.rarity].frame,
				)}
			>
				<ElixirTooltipContent elixir={elixir.value} />
			</PopoverContent>
		</Popover>
	)
}

const ElixirTooltipContent = ({ elixir }: { elixir: Elixir }) => (
	<div
		className={cn(
			"relative flex w-full flex-col rounded-lg px-4 py-2",
			rarityTone[elixir.rarity].surface,
		)}
	>
		<ElixirRarityBadge rarity={elixir.rarity} className="absolute top-4 left-4" />
		<div className="relative flex items-center justify-center">
			<div className="absolute top-0 right-0 bottom-0 left-0 z-9 mx-auto w-20 rounded-full" />
			<IconImage
				featuredImage={elixir.image}
				alt={`${elixir.title} Image`}
				width={96}
				height={96}
				sizes="96px"
				className="relative z-10 h-24 w-auto p-2"
			/>
		</div>
		<div className="relative z-10 -mt-3">
			<div className={cn("px-4 text-center text-lg font-bold", rarityTone[elixir.rarity].text)}>
				{elixir.title}
			</div>
			<div className="mt-6 pb-8">
				<div className={cn("text-center text-sm", rarityTone[elixir.rarity].text)}>
					{elixir.description}
				</div>
			</div>
		</div>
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
