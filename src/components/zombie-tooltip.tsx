import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import type { Zombie, ZombieKey, ZombieType } from "@/data/zombies"
import { cn } from "cn"
import { Array as Arr, Option } from "effect"
import { ArrowRight } from "lucide-react"
import AmmoModTooltip from "@/components/ammo-mod-tooltip"
import { CustomLink } from "@/components/custom-link"
import { GuideTooltip } from "@/components/guide-tooltip"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
import {
	TooltipBanner,
	TooltipCard,
	TooltipFacts,
	TooltipFooter,
	TooltipHeading,
} from "@/components/tooltip-card"
import { resolveGameVariantOption } from "@/data/registry-helpers"
import { getWeakPointByKey } from "@/data/weak-points"
import { getZombieByKey } from "@/data/zombies"
import { classTable } from "@/lib/class-table"

interface ZombieTooltipProps {
	zombieKey: RegistryKeyInput<ZombieKey>
	/** Game the tooltip is shown for. Defaults to the zombie's first appearance. */
	game?: RegistryKeyInput<GameKey> | undefined
}

export default function ZombieTooltip({ zombieKey, game }: ZombieTooltipProps) {
	const baseZombie = getZombieByKey(zombieKey)

	const contextGame =
		game ?? baseZombie.pipe(Option.flatMap(z => Arr.head(z.games))).valueOrUndefined

	const zombie = resolveGameVariantOption(baseZombie, contextGame)

	if (Option.isNone(zombie)) {
		console.error(`Unable to render tooltip for zombie: ${zombieKey}`)

		return "[MISSING_ZOMBIE]"
	}

	return (
		<GuideTooltip
			label={zombie.value.title}
			trigger={<ZombieTrigger zombie={zombie.value} />}
			variant="inline"
		>
			<ZombieTooltipContent zombie={zombie.value} game={contextGame} />
		</GuideTooltip>
	)
}

const ZombieTrigger = ({ zombie }: { zombie: Zombie }) => (
	<span
		className={cn(
			"text-center underline decoration-dotted underline-offset-4 hover:no-underline",
			typeTextTone[zombie.type],
		)}
	>
		{zombie.title}
	</span>
)

const ZombieTooltipContent = ({
	zombie,
	game,
}: {
	zombie: Zombie
	game?: RegistryKeyInput<GameKey> | undefined
}) => {
	const weakPoints = Arr.getSomes(Arr.map(zombie.weakPoints, key => getWeakPointByKey(key)))

	return (
		<TooltipCard>
			<TooltipBanner
				image={zombie.image}
				alt={`${zombie.title} Image`}
				glow={typeGlow[zombie.type]}
				fit="portrait"
			/>
			{/* The meters stand in for the eyebrow: the type would only repeat what they show. */}
			<TooltipHeading
				title={zombie.title}
				eyebrow={
					<div className="flex items-center gap-3">
						<ZombieTypeMeter type={zombie.type} />
						<SpeedMeter speed={zombie.speed} />
					</div>
				}
			/>
			<TooltipFacts
				facts={[
					{
						label: "Weak points",
						// Red like the bestiary entry; a muted None so it doesn't read as a weak point.
						value: Arr.isArrayNonEmpty(weakPoints) ? (
							<span className="text-threat-extreme-foreground">
								{Arr.join(
									Arr.map(weakPoints, weakPoint => weakPoint.title),
									" · ",
								)}
							</span>
						) : (
							<span className="font-normal text-muted-foreground">None</span>
						),
					},
					{
						label: "Elemental",
						// Each weakness opens its ammo mod's tooltip.
						value: Arr.isArrayNonEmpty(zombie.elementalWeakness) ? (
							<span className="flex flex-wrap gap-x-3 gap-y-1">
								{Arr.map(zombie.elementalWeakness, weakness => (
									<AmmoModTooltip key={weakness} ammoModKey={weakness} game={game} />
								))}
							</span>
						) : (
							<span className="font-normal text-muted-foreground">None</span>
						),
					},
				]}
			/>
			<TooltipFooter>
				<CustomLink
					to="/bestiary/$zombieId"
					params={{ zombieId: zombie.id }}
					className="flex items-center gap-1 text-xs font-medium text-brand-700 underline-offset-4 hover:underline dark:text-brand-500"
				>
					View in bestiary
					<ArrowRight aria-hidden className="size-3.5" />
				</CustomLink>
			</TooltipFooter>
		</TooltipCard>
	)
}

const typeTextTone = classTable({
	Normal: "text-threat-low-foreground decoration-threat-low",
	Special: "text-threat-medium-foreground decoration-threat-medium",
	Elite: "text-threat-high-foreground decoration-threat-high",
	Boss: "text-threat-extreme-foreground decoration-threat-extreme",
} satisfies Record<ZombieType, string>)

const typeGlow = classTable({
	Normal: "from-threat-low/25",
	Special: "from-threat-medium/25",
	Elite: "from-threat-high/25",
	Boss: "from-threat-extreme/25",
} satisfies Record<ZombieType, string>)
