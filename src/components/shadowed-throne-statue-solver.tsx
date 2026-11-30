import { cn } from "cn"
import { Array as Arr } from "effect"
import { CheckCircle2Icon } from "lucide-react"
import { useReducer } from "react"
import {
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverResetButton,
	SolverResult,
} from "@/components/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
	canResetStatues,
	formatStatueTurns,
	initialStatueSolver,
	StatueSolverMessage,
	statueSolverStatus,
	StatueSolverStatus,
	updateStatueSolver,
	visibleStatues,
} from "@/solvers/shadowed-throne-statues"
import {
	DIRECTION_NAMES,
	DIRECTION_SYMBOLS,
	STATUE_LABELS,
	TARGET_DIRECTION,
	WALL_IDS,
	type WallId,
} from "@/utils/shadowed-throne-statue"

function isWallId(value: unknown): value is WallId {
	return Arr.some(WALL_IDS, id => id === value)
}

export default function ShadowedThroneStatueSolver() {
	const [model, dispatch] = useReducer(updateStatueSolver, initialStatueSolver)
	const visibleDirections = visibleStatues(model)
	const status = statueSolverStatus(model)

	return (
		<SolverCard className="max-w-md">
			<SolverHeader
				title="Statue Solver"
				description="Pick the wall, then click each statue until its facing matches the game. Front points at Barbarossa."
			/>
			<CardContent className="space-y-4 px-5">
				<Tabs
					value={model.wallId}
					onValueChange={value => {
						if (!isWallId(value)) return
						dispatch(StatueSolverMessage.WallSelected({ wallId: value }))
					}}
					className="w-full"
				>
					<TabsList aria-label="Wall" className="grid w-full grid-cols-4">
						{Arr.map(WALL_IDS, id => (
							<TabsTrigger key={id} value={id}>
								Wall {id}
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>

				<div className="grid grid-cols-4 gap-2" role="group" aria-label="Statues">
					{Arr.map(visibleDirections, (direction, index) => {
						const label = STATUE_LABELS[index]
						const name = DIRECTION_NAMES[direction]
						const isFront = direction === TARGET_DIRECTION

						return (
							<button
								key={label}
								type="button"
								onClick={() => dispatch(StatueSolverMessage.StatueTurned({ index }))}
								aria-label={`Statue ${label}, facing ${name}`}
								className={cn(
									"flex h-22 flex-col items-center justify-center gap-0.5 rounded-xl border border-border/80 bg-background/60 text-sm transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100",
									visibleDirections.length === 3 && index === 0 && "col-start-1",
									"hover:border-foreground/25 hover:bg-muted/60",
									isFront &&
										"border-primary/70 bg-primary/12 shadow-xs ring-1 ring-primary/30 hover:bg-primary/15",
								)}
							>
								<span
									className={cn(
										"text-2xl leading-none",
										isFront ? "text-primary" : "text-foreground",
									)}
								>
									{DIRECTION_SYMBOLS[direction]}
								</span>
								<span className="text-xs font-semibold text-foreground">{label}</span>
								<span
									className={cn(
										"text-[11px] capitalize",
										isFront ? "font-medium text-primary" : "text-muted-foreground",
									)}
								>
									{name}
								</span>
							</button>
						)
					})}
				</div>

				<SolverResult
					tone={StatueSolverStatus.$match(status, {
						Idle: () => "idle" as const,
						AlreadySolved: () => "solved" as const,
						Solved: () => "solved" as const,
						Invalid: () => "warning" as const,
						Unsolved: () => "warning" as const,
					})}
					label="Solution"
					action={
						canResetStatues(model) ? (
							<div className="flex items-center gap-1">
								{StatueSolverStatus.$is("Solved")(status) ? (
									<CopyCodeButton value={formatStatueTurns(status.turns)} label="Copy turn order" />
								) : null}
								<SolverResetButton
									onClick={() => dispatch(StatueSolverMessage.Reset())}
									className="h-6 px-2 text-xs"
								/>
							</div>
						) : null
					}
				>
					{StatueSolverStatus.$match(status, {
						Idle: () => (
							<p className="text-center text-sm text-muted-foreground">
								Set the statues to their in-game facings.
							</p>
						),
						AlreadySolved: () => (
							<div className="flex items-center justify-center gap-2 text-center text-sm text-foreground">
								<CheckCircle2Icon className="size-4 shrink-0 text-primary" />
								<span>Already solved. Every statue faces the center.</span>
							</div>
						),
						Invalid: ({ statue }) => (
							<p className="text-center text-sm text-amber-800 dark:text-amber-200">
								{`Check statue ${statue}. That facing cannot reach the center on this wall.`}
							</p>
						),
						Unsolved: () => (
							<p className="text-center text-sm text-amber-800 dark:text-amber-200">
								These facings do not solve. Check the wall and each statue.
							</p>
						),
						Solved: ({ turns }) => (
							<ol className="list-none space-y-1.5 pl-0">
								{Arr.map(turns, (turn, stepIndex) => (
									<li
										key={turn.statue}
										className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-sm dark:bg-background/40"
									>
										<span className="flex items-center gap-2 font-medium text-foreground">
											<span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary tabular-nums">
												{stepIndex + 1}
											</span>
											<span>Turn statue {turn.statue}</span>
										</span>
										<span className="rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums">
											{turn.times}×
										</span>
									</li>
								))}
							</ol>
						),
					})}
				</SolverResult>
			</CardContent>
		</SolverCard>
	)
}
