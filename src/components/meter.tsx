import type { MainQuestDifficulty } from "@/data/maps"
import type { RelicType } from "@/data/relics"
import type { ZombieSpeed, ZombieType } from "@/data/zombies"
import type { ReactNode } from "react"
import { cn } from "cn"
import { Array as Arr } from "effect"

const STEPS = [1, 2, 3, 4] as const

export type MeterLevel = (typeof STEPS)[number]

/** Most scales have four steps; relic tiers have three. */
export type MeterSteps = 3 | 4

const tone = {
	1: { text: "text-threat-low-foreground", bar: "bg-threat-low" },
	2: { text: "text-threat-medium-foreground", bar: "bg-threat-medium" },
	3: { text: "text-threat-high-foreground", bar: "bg-threat-high" },
	4: { text: "text-threat-extreme-foreground", bar: "bg-threat-extreme" },
} satisfies Record<MeterLevel, { text: string; bar: string }>

/** For a scale that isn't a danger rating, so color only ever means type, difficulty or tier. */
const neutralTone = { text: "text-muted-foreground", bar: "bg-foreground/60" }

const height = { 1: "h-1.5", 2: "h-2", 3: "h-2.5", 4: "h-3" } satisfies Record<MeterLevel, string>

/**
 * A three- or four-step signal meter followed by its label. The label carries the meaning; the bars are decoration.
 * Inside a `group` card, the filled bars climb one by one on hover.
 */
export function Meter({
	level,
	steps = 4,
	neutral = false,
	children,
	className,
}: {
	level: MeterLevel
	steps?: MeterSteps
	/** Grey instead of the level's color. */
	neutral?: boolean
	children: ReactNode
	className?: string | undefined
}) {
	const { text, bar } = neutral ? neutralTone : tone[level]

	return (
		<span className={cn("inline-flex items-center gap-2 text-xs font-medium", text, className)}>
			<span aria-hidden className="flex items-end gap-0.5">
				{Arr.map(Arr.take(STEPS, steps), step => (
					<span
						key={step}
						className={cn(
							"w-[3px] origin-bottom rounded-[1px]",
							height[step],
							step <= level
								? cn(bar, "motion-safe:pointer-fine:group-hover:animate-meter-climb")
								: "bg-foreground/15",
						)}
						style={{ animationDelay: `${(step - 1) * 70}ms` }}
					/>
				))}
			</span>
			{children}
		</span>
	)
}

const difficultyLevel = {
	Easy: 1,
	Medium: 2,
	Hard: 3,
	"Very Hard": 4,
} satisfies Record<MainQuestDifficulty, MeterLevel>

/** Quest difficulty as a meter: Easy → Very Hard. */
export function DifficultyMeter({
	difficulty,
	className,
}: {
	difficulty: MainQuestDifficulty
	className?: string | undefined
}) {
	return (
		<Meter level={difficultyLevel[difficulty]} className={className}>
			{difficulty}
		</Meter>
	)
}

const typeLevel = {
	Normal: 1,
	Special: 2,
	Elite: 3,
	Boss: 4,
} satisfies Record<ZombieType, MeterLevel>

/** Zombie type as a meter, Normal → Boss. A type, not a threat rating: a higher type is usually, not always, more dangerous. */
export function ZombieTypeMeter({
	type,
	className,
}: {
	type: ZombieType
	className?: string | undefined
}) {
	return (
		<Meter level={typeLevel[type]} className={className}>
			{type}
		</Meter>
	)
}

const speedLevel = {
	Slow: 1,
	Moderate: 2,
	Fast: 3,
} satisfies Record<ZombieSpeed, MeterLevel>

/** Zombie speed as a three-step grey meter, Slow → Fast. Grey, so it isn't read as a second type rating. */
export function SpeedMeter({
	speed,
	className,
}: {
	speed: ZombieSpeed
	className?: string | undefined
}) {
	return (
		<Meter level={speedLevel[speed]} steps={3} neutral className={className}>
			{speed}
		</Meter>
	)
}

const relicTier = {
	Grim: 1,
	Sinister: 2,
	Wicked: 3,
} satisfies Record<Exclude<RelicType, "Special">, MeterLevel>

/**
 * Relic type. Grim → Sinister → Wicked is a ladder, so it's a three-step meter that Wicked fills.
 * Special isn't a step on it, so it gets no meter, only iridescent text that sweeps on card hover.
 */
export function RelicTypeLabel({
	type,
	className,
}: {
	type: RelicType
	className?: string | undefined
}) {
	if (type === "Special")
		return (
			<span
				className={cn(
					"text-iridescent text-xs font-semibold motion-safe:pointer-fine:group-hover:bg-position-[100%_0]",
					className,
				)}
			>
				{type}
			</span>
		)

	return (
		<Meter level={relicTier[type]} steps={3} className={className}>
			{type}
		</Meter>
	)
}
