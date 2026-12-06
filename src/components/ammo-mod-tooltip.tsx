import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { Array as Arr, Option, Predicate, Result } from "effect"
import AugmentTooltip from "@/components/augment-tooltip"
import IconImage from "@/components/icon-image"
import { ResponsiveHoverCard } from "@/components/responsive-hover-card"
import { Separator } from "@/components/ui/separator"
import { type AmmoMod, type AmmoModKey, getAmmoModByKey } from "@/data/ammo-mods"
import { type Augment, getAugmentByKey } from "@/data/augments"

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
		<ResponsiveHoverCard trigger={<AmmoModTrigger ammoMod={ammoMod.value} />}>
			<AmmoModTooltipContent ammoMod={ammoMod.value} game={game} />
		</ResponsiveHoverCard>
	)
}

const AmmoModTrigger = ({ ammoMod }: { ammoMod: AmmoMod }) => (
	<span className="inline-flex items-baseline justify-center gap-0.5">
		<IconImage
			featuredImage={ammoMod.image}
			alt={`${ammoMod.title} Image`}
			width={24}
			height={24}
			sizes="64px"
			className="my-auto h-[1.35em] w-auto"
		/>
		<span className="text-center text-tooltip-foreground underline decoration-tooltip-foreground decoration-dotted underline-offset-4 group-hover:no-underline">
			{ammoMod.title}
		</span>
	</span>
)

const AmmoModTooltipContent = ({
	ammoMod,
	game,
}: {
	ammoMod: AmmoMod
	game?: RegistryKeyInput<GameKey> | undefined
}) => {
	const ammoModAugments: Augment[] = Option.match(ammoMod.augments, {
		onNone: () => [],
		onSome: tuple =>
			Arr.filter(
				Arr.filterMap(tuple, augmentKey =>
					Predicate.isNotUndefined(augmentKey)
						? Result.succeed(getAugmentByKey(augmentKey, game).valueOrUndefined)
						: Result.failVoid,
				),
				Predicate.isNotUndefined,
			),
	})

	return (
		<div className="relative flex w-full flex-col rounded-md px-4 py-2">
			<div className="relative flex items-center justify-center">
				<IconImage
					featuredImage={ammoMod.image}
					alt={`${ammoMod.title} Image`}
					width={80}
					height={80}
					sizes="64px"
					className="relative z-10 h-20 w-auto p-2"
				/>
			</div>
			<div className="relative z-10 -mt-3">
				<div className="px-4 text-center text-lg font-bold text-foreground">{ammoMod.title}</div>
				<div className="mt-2 pb-4">
					<p className="text-center text-sm text-foreground">{ammoMod.description}</p>
				</div>
				{Arr.isArrayNonEmpty(ammoModAugments) ? (
					<>
						<Separator />
						<div className="my-4 flex flex-col items-center justify-center">
							<div className="flex w-full flex-col gap-3">
								<h4 className="text-start text-sm font-semibold text-major-augment">
									MAJOR AUGMENTS
								</h4>
								<div className="flex flex-wrap gap-3">
									{Arr.filterMap(ammoModAugments, augment =>
										augment.type === "Major"
											? Result.succeed(
													<div key={augment.id} className="shrink-0">
														<AugmentTooltip augment={augment} />
													</div>,
												)
											: Result.failVoid,
									)}
								</div>
							</div>
							<Separator className="my-4" />
							<div className="flex w-full flex-col gap-3">
								<h4 className="text-start text-sm font-semibold tracking-wide text-tooltip-foreground">
									MINOR AUGMENTS
								</h4>
								<div className="flex flex-wrap gap-3">
									{Arr.filterMap(ammoModAugments, augment =>
										augment.type === "Minor"
											? Result.succeed(
													<div key={augment.id} className="shrink-0">
														<AugmentTooltip augment={augment} />
													</div>,
												)
											: Result.failVoid,
									)}
								</div>
							</div>
						</div>
					</>
				) : null}
			</div>
		</div>
	)
}
