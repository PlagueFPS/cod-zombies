import type { Augment, AugmentKey } from "@/data/augments"
import type { GameKey } from "@/data/games"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Predicate, Option } from "effect"
import { GuideTooltip } from "@/components/guide-tooltip"
import IconImage from "@/components/icon-image"
import { TooltipEyebrow } from "@/components/tooltip-eyebrow"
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
		<GuideTooltip
			label={augment.value.title}
			trigger={<AugmentTrigger augment={augment.value} />}
			className="p-0"
		>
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

const AugmentTooltipContent = ({ augment }: { augment: Augment }) => (
	<div
		className={cn("relative flex w-full flex-col rounded-lg px-4 pt-2 pb-5", {
			"bg-major-augment-radial": augment.type === "Major",
			"bg-minor-augment-radial": augment.type === "Minor",
		})}
	>
		<div className="relative flex items-center justify-center">
			<IconImage
				featuredImage={augment.image}
				alt={`${augment.title} Image`}
				width={80}
				height={80}
				sizes="64px"
				className="relative z-10 h-20 w-auto p-2"
			/>
		</div>
		<div className="relative z-10 flex flex-col items-center gap-1">
			<TooltipEyebrow
				items={[
					{
						label: `${augment.type} augment`,
						className:
							augment.type === "Major"
								? "text-major-augment"
								: "text-brand-700 dark:text-brand-500",
					},
				]}
			/>
			<div
				className={cn("px-4 text-center text-lg font-bold", {
					"text-major-augment": augment.type === "Major",
					"text-tooltip-foreground": augment.type === "Minor",
				})}
			>
				{augment.title}
			</div>
		</div>
		<p
			className={cn("mt-3 text-center text-sm", {
				"text-major-augment-foreground": augment.type === "Major",
				"text-tooltip-foreground": augment.type === "Minor",
			})}
		>
			{augment.description}
		</p>
	</div>
)
