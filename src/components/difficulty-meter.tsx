import type { MainQuestDifficulty } from "@/data/maps"
import { cn } from "cn"
import { Array as Arr } from "effect"

const LEVELS = [1, 2, 3, 4] as const

const difficulty = {
	Easy: { level: 1, text: "text-threat-low-foreground", bar: "bg-threat-low" },
	Medium: { level: 2, text: "text-threat-medium-foreground", bar: "bg-threat-medium" },
	Hard: { level: 3, text: "text-threat-high-foreground", bar: "bg-threat-high" },
	"Very Hard": { level: 4, text: "text-threat-extreme-foreground", bar: "bg-threat-extreme" },
} satisfies Record<MainQuestDifficulty, { level: number; text: string; bar: string }>

/** Difficulty as a four-step signal meter followed by its name. The name carries the meaning; the bars are decoration. */
export function DifficultyMeter({
	difficulty: name,
	className,
}: {
	difficulty: MainQuestDifficulty
	className?: string
}) {
	const { level, text, bar } = difficulty[name]

	return (
		<span className={cn("inline-flex items-center gap-2 text-xs font-medium", text, className)}>
			<span aria-hidden className="flex items-end gap-0.5">
				{Arr.map(LEVELS, step => (
					<span
						key={step}
						className={cn(
							"w-[3px] rounded-[1px]",
							{ 1: "h-1.5", 2: "h-2", 3: "h-2.5", 4: "h-3" }[step],
							step <= level ? bar : "bg-foreground/15",
						)}
					/>
				))}
			</span>
			{name}
		</span>
	)
}
