import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { Array as Arr, Option, Predicate, Result } from "effect"
import AugmentTooltip from "@/components/augment-tooltip"
import IconImage from "@/components/icon-image"
import { ResponsiveHoverCard } from "@/components/responsive-hover-card"
import { Separator } from "@/components/ui/separator"
import { type Augment, getAugmentByKey } from "@/data/augments"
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
		<ResponsiveHoverCard trigger={<PerkTrigger perk={perk.value} />}>
			<PerkTooltipContent perk={perk.value} game={game} />
		</ResponsiveHoverCard>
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
}) => {
	const perkAugments: Augment[] = Option.match(perk.augments, {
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
					featuredImage={perk.image}
					alt={`${perk.title} Image`}
					width={80}
					height={80}
					sizes="64px"
					className="relative z-10 h-20 w-auto p-2"
				/>
			</div>
			<div className="relative z-10 -mt-3">
				<div className="px-4 text-center text-lg font-bold text-foreground">{perk.title}</div>
				<div className="my-2">
					<div className="text-center text-sm text-foreground">{perk.description}</div>
				</div>
				{Option.match(perk.modifier, {
					onSome: modifier => (
						<blockquote className="mt-6 rounded-lg border border-brand-border bg-brand-surface p-4 shadow-lg">
							<div className="flex items-start">
								<p className="text-sm text-brand-foreground">
									<span className="mr-1 font-bold text-brand">MODIFIER:</span>
									{modifier}
								</p>
							</div>
						</blockquote>
					),
					onNone: () =>
						Arr.isArrayNonEmpty(perkAugments) ? (
							<>
								<Separator />
								<div className="my-4 flex flex-col items-center justify-center">
									<div className="flex flex-col gap-3">
										<h4 className="text-start text-sm font-semibold tracking-wide text-major-augment">
											MAJOR AUGMENTS
										</h4>
										<div className="flex flex-wrap gap-3">
											{Arr.filterMap(perkAugments, augment =>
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
										<h4 className="text-start text-sm font-semibold tracking-wide text-brand-foreground">
											MINOR AUGMENTS
										</h4>
										<div className="flex flex-wrap gap-3">
											{Arr.filterMap(perkAugments, augment =>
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
						) : null,
				})}
			</div>
		</div>
	)
}
