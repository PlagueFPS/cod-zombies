import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import type { Zombie, ZombieKey, ZombieType } from "@/data/zombies"
import { cn } from "cn"
import { Array as Arr, Option } from "effect"
import { AlertTriangle, ExternalLinkIcon, Target } from "lucide-react"
import AmmoModTooltip from "@/components/ammo-mod-tooltip"
import { CustomLink } from "@/components/custom-link"
import { GuideTooltip } from "@/components/guide-tooltip"
import IconImage from "@/components/icon-image"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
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
			className={cn("bg-background p-0", typeRingTone[zombie.value.type])}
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
		<div className="relative flex w-full max-w-sm flex-col rounded-md">
			<div className="flex items-center justify-between rounded-t-md bg-accent px-4 py-2 dark:bg-accent/50">
				<div className="flex w-fit items-center gap-3">
					<ZombieTypeMeter type={zombie.type} />
					<SpeedMeter speed={zombie.speed} />
				</div>
				<CustomLink
					to="/bestiary/$zombieId"
					params={{ zombieId: zombie.id }}
					className="flex items-center justify-center gap-1 text-xs"
					aria-label="View Zombie Details"
				>
					<ExternalLinkIcon
						className={cn(
							"size-4.5 transition-colors hover:text-primary dark:hover:text-primary",
							typeTextTone[zombie.type],
						)}
					/>
				</CustomLink>
			</div>
			<div className="mt-2 grid grid-cols-2">
				<div className="flex h-full flex-col">
					<div className={cn("pl-3 text-lg font-bold", typeTextTone[zombie.type])}>
						{zombie.title}
					</div>
					<IconImage
						featuredImage={zombie.image}
						alt={`${zombie.title} Image`}
						width={272}
						height={272}
						sizes="272px"
						className="relative z-10 aspect-square w-full rounded-lg object-cover object-top p-2"
					/>
				</div>
				<div className="mt-2 flex flex-col gap-4">
					<div>
						<h3 className="mb-2 flex items-center gap-1 text-sm font-semibold text-foreground">
							<Target className="size-4 text-destructive" />
							Weak points
						</h3>
						{/* Red text like the bestiary entry; a muted None so it doesn't read as a weak point. */}
						{Arr.isArrayNonEmpty(weakPoints) ? (
							<p className="text-sm font-medium text-threat-extreme-foreground">
								{Arr.join(
									Arr.map(weakPoints, weakPoint => weakPoint.title),
									" · ",
								)}
							</p>
						) : (
							<p className="text-sm text-muted-foreground">None</p>
						)}
					</div>
					<div>
						<h3 className="mb-2 flex items-center gap-1 text-sm font-semibold text-foreground">
							<AlertTriangle className="size-4 text-brand" />
							Elemental weaknesses
						</h3>
						<div className="flex flex-wrap items-center gap-2 text-sm">
							{Arr.isArrayNonEmpty(zombie.elementalWeakness) ? (
								Arr.map(zombie.elementalWeakness, weakness => (
									<AmmoModTooltip key={weakness} ammoModKey={weakness} game={game} />
								))
							) : (
								<span className="text-foreground dark:text-foreground/80">
									No elemental weaknesses
								</span>
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	)
}

const typeTextTone = classTable({
	Normal: "text-threat-low-foreground decoration-threat-low",
	Special: "text-threat-medium-foreground decoration-threat-medium",
	Elite: "text-threat-high-foreground decoration-threat-high",
	Boss: "text-threat-extreme-foreground decoration-threat-extreme",
} satisfies Record<ZombieType, string>)

const typeRingTone = classTable({
	Normal: "ring-threat-low/50",
	Special: "ring-threat-medium/50",
	Elite: "ring-threat-high/50",
	Boss: "ring-threat-extreme/50",
} satisfies Record<ZombieType, string>)
