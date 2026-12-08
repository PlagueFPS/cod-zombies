import type { Augment, AugmentKey, AugmentTuple } from "@/data/augments"
import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Array as Arr, Option, Predicate } from "effect"
import { GuideTooltip } from "@/components/guide-tooltip"
import IconImage from "@/components/icon-image"
import {
	TooltipBanner,
	TooltipCard,
	TooltipEyebrow,
	TooltipHeading,
	TooltipSection,
	TooltipText,
} from "@/components/tooltip-card"
import { getAugmentByKey } from "@/data/augments"

interface AugmentTooltipPropsWithKey {
	augmentKey: RegistryKeyInput<AugmentKey>
	augment?: never
}

interface AugmentTooltipPropsWithAugment {
	augmentKey?: never
	augment: Augment
}

type AugmentTooltipProps = (AugmentTooltipPropsWithKey | AugmentTooltipPropsWithAugment) & {
	game?: RegistryKeyInput<GameKey> | undefined
}

export default function AugmentTooltip(props: AugmentTooltipProps) {
	const augment = Predicate.isNotUndefined(props.augmentKey)
		? getAugmentByKey(props.augmentKey, props.game)
		: Option.fromUndefinedOr(props.augment)

	if (Option.isNone(augment)) {
		console.error(`Unable to render tooltip for augment: ${props.augmentKey ?? props.augment?.id}`)

		return "[MISSING_AUGMENT]"
	}

	return (
		<GuideTooltip label={augment.value.title} trigger={<AugmentTrigger augment={augment.value} />}>
			<AugmentTooltipContent augment={augment.value} />
		</GuideTooltip>
	)
}

const AugmentTrigger = ({ augment }: { augment: Augment }) => (
	<span className="inline-flex items-baseline justify-center gap-0.5">
		<IconImage
			featuredImage={augment.image}
			alt={`${augment.title} Image`}
			width={24}
			height={24}
			sizes="64px"
			className="my-auto h-[1.35em] w-auto"
		/>
		<span
			className={cn(
				"text-center underline decoration-dotted underline-offset-4 group-hover:no-underline",
				{
					"text-major-augment decoration-major-augment": augment.type === "Major",
					"text-tooltip-foreground decoration-tooltip-foreground": augment.type === "Minor",
				},
			)}
		>
			{augment.title}
		</span>
	</span>
)

const AugmentTooltipContent = ({ augment }: { augment: Augment }) => {
	const tone = typeTone[augment.type]

	return (
		<TooltipCard>
			<TooltipBanner image={augment.image} alt={`${augment.title} Image`} glow={tone.glow} />
			<TooltipHeading
				title={augment.title}
				eyebrow={
					<TooltipEyebrow items={[{ label: `${augment.type} augment`, className: tone.text }]} />
				}
			/>
			<TooltipText>{augment.description}</TooltipText>
		</TooltipCard>
	)
}

const typeTone = {
	Major: { text: "text-major-augment", glow: "from-major-augment/25" },
	Minor: { text: "text-brand-700 dark:text-brand-500", glow: "from-brand/25" },
} as const satisfies Record<Augment["type"], { text: string; glow: string }>

/**
 * The augments of a perk, ammo mod or field upgrade, Major then Minor. Each is a name that opens its
 * own augment tooltip, so the card stays short and the details are one hover or tap away.
 */
export function AugmentSections({
	augments,
	game,
}: {
	augments: Option.Option<AugmentTuple>
	game?: RegistryKeyInput<GameKey> | undefined
}) {
	const all = Option.match(augments, {
		onNone: () => [],
		onSome: keys =>
			Arr.getSomes(
				Arr.map(Arr.filter(keys, Predicate.isNotUndefined), key => getAugmentByKey(key, game)),
			),
	})

	return Arr.map(["Major", "Minor"] as const, type => {
		const group = Arr.filter(all, augment => augment.type === type)

		return Arr.isArrayNonEmpty(group) ? (
			<TooltipSection key={type} label={`${type} augments`} labelClassName={typeTone[type].text}>
				<div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-medium">
					{Arr.map(group, augment => (
						<AugmentTooltip key={augment.id} augment={augment} game={game} />
					))}
				</div>
			</TooltipSection>
		) : null
	})
}
