import type { MainQuestDifficulty } from "@/data/maps"
import type { RelicType } from "@/data/relics"
import type { ZombieSpeed, ZombieType } from "@/data/zombies"
import type { Styled } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { classTable } from "@/utils/class-table"

const STEPS = [1, 2, 3, 4] as const

export type MeterLevel = (typeof STEPS)[number]

/** Most scales have four steps; relic tiers have three. */
export type MeterSteps = 3 | 4

const tone = classTable({
	1: { text: "text-threat-low-foreground", bar: "bg-threat-low" },
	2: { text: "text-threat-medium-foreground", bar: "bg-threat-medium" },
	3: { text: "text-threat-high-foreground", bar: "bg-threat-high" },
	4: { text: "text-threat-extreme-foreground", bar: "bg-threat-extreme" },
} satisfies Record<MeterLevel, { text: string; bar: string }>)

/** For a scale that isn't a danger rating, so color only ever means type, difficulty or tier. */
const neutralTone = classTable({ text: "text-muted-foreground", bar: "bg-foreground/60" })

const height = classTable({
	1: "h-1.5",
	2: "h-2",
	3: "h-2.5",
	4: "h-3",
} satisfies Record<MeterLevel, string>)

/** Signal bars and a label. The label carries the meaning, and the bars are decoration that climbs when a `group` card is hovered. */
export const Meter = <M>(
	h: Html.H<M>,
	{
		level,
		steps = 4,
		neutral = false,
		label,
		class: className,
	}: Styled & {
		readonly level: MeterLevel
		readonly label: string
		readonly steps?: MeterSteps
		/** Grey instead of the level's color. */
		readonly neutral?: boolean
	},
) => {
	const { text, bar } = neutral ? neutralTone : tone[level]

	return h.span
		.class(cn("inline-flex items-center gap-2 text-xs font-medium", text, className))
		.children(
			h.span
				.class(cn("flex items-end gap-0.5"))
				.attr("aria-hidden", "true")
				.children(
					...Arr.map(Arr.take(STEPS, steps), step =>
						h.span
							.key(String(step))
							.class(
								cn(
									"w-[3px] origin-bottom rounded-[1px]",
									height[step],
									step <= level
										? [bar, "motion-safe:pointer-fine:group-hover:animate-meter-climb"]
										: "bg-foreground/15",
								),
							)
							.style({ animationDelay: `${(step - 1) * 70}ms` }),
					),
				),
			label,
		)
}

const difficultyLevel = {
	Easy: 1,
	Medium: 2,
	Hard: 3,
	"Very Hard": 4,
} satisfies Record<MainQuestDifficulty, MeterLevel>

export const DifficultyMeter = <M>(
	h: Html.H<M>,
	{ difficulty, class: className }: Styled & { readonly difficulty: MainQuestDifficulty },
) => Meter(h, { level: difficultyLevel[difficulty], label: difficulty, class: className })

const typeLevel = {
	Normal: 1,
	Special: 2,
	Elite: 3,
	Boss: 4,
} satisfies Record<ZombieType, MeterLevel>

/** A type, not a threat rating: a higher type is usually, not always, more dangerous. */
export const ZombieTypeMeter = <M>(
	h: Html.H<M>,
	{ type, class: className }: Styled & { readonly type: ZombieType },
) => Meter(h, { level: typeLevel[type], label: type, class: className })

const speedLevel = {
	Slow: 1,
	Moderate: 2,
	Fast: 3,
} satisfies Record<ZombieSpeed, MeterLevel>

/** Grey, so it isn't read as a second type rating. */
export const SpeedMeter = <M>(
	h: Html.H<M>,
	{ speed, class: className }: Styled & { readonly speed: ZombieSpeed },
) => Meter(h, { level: speedLevel[speed], steps: 3, neutral: true, label: speed, class: className })

const relicTier = {
	Grim: 1,
	Sinister: 2,
	Wicked: 3,
} satisfies Record<Exclude<RelicType, "Special">, MeterLevel>

/** Grim, Sinister and Wicked are steps of a meter. Special isn't one of them, so it gets iridescent text and no meter. */
export const RelicTypeLabel = <M>(
	h: Html.H<M>,
	{ type, class: className }: Styled & { readonly type: RelicType },
) => {
	if (type === "Special")
		return h.span
			.class(
				cn(
					"text-iridescent text-xs font-semibold motion-safe:pointer-fine:group-hover:bg-position-[100%_0]",
					className,
				),
			)
			.children(type)

	return Meter(h, { level: relicTier[type], steps: 3, label: type, class: className })
}
