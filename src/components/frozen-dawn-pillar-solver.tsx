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
import {
	formatPillarShots,
	initialPillarSolver,
	pillarShotList,
	pillarSolverStatus,
	PillarSolverMessage,
	PillarSolverStatus,
	updatePillarSolver,
} from "@/solvers/frozen-dawn-pillars"
import {
	DIRECTION_NAMES,
	DIRECTION_SYMBOLS,
	PILLAR_IDS,
	PILLAR_LABELS,
} from "@/utils/frozen-dawn-pillar"

export default function FrozenDawnPillarSolver() {
	const [model, dispatch] = useReducer(updatePillarSolver, initialPillarSolver)
	const { directions, hasInput } = model
	const status = pillarSolverStatus(model)

	return (
		<SolverCard className="max-w-md">
			<SolverHeader
				title="Pillar Solver"
				description="Label the blocks A–D from left to right. Click each block to match its in-game facing (down = front, up = back)."
			/>
			<CardContent className="space-y-4 px-5">
				<div className="rounded-lg border border-border/60 bg-muted/35 px-3 py-2 text-center text-xs text-muted-foreground dark:bg-muted/20">
					Shooting a block turns it 180° and touching blocks 90°. Setting a facing here only changes
					that block.
				</div>

				<div className="grid grid-cols-4 gap-2" role="group" aria-label="Pillar blocks">
					{Arr.map(PILLAR_IDS, id => {
						const isFront = directions[id] === 0
						const facingName = DIRECTION_NAMES[directions[id]]

						return (
							<button
								key={id}
								type="button"
								onClick={() => dispatch(PillarSolverMessage.BlockTurned({ id }))}
								aria-label={`Block ${PILLAR_LABELS[id]}, facing ${facingName}`}
								className={cn(
									"flex h-22 flex-col items-center justify-center gap-0.5 rounded-xl border border-border/80 bg-background/60 text-sm transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100",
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
									{DIRECTION_SYMBOLS[directions[id]]}
								</span>
								<span className="text-xs font-semibold text-foreground">{PILLAR_LABELS[id]}</span>
								<span
									className={cn(
										"text-[11px] capitalize",
										isFront ? "font-medium text-primary" : "text-muted-foreground",
									)}
								>
									{facingName}
								</span>
							</button>
						)
					})}
				</div>

				<SolverResult
					tone={PillarSolverStatus.$match(status, {
						Idle: () => "idle" as const,
						Unsolvable: () => "warning" as const,
						AlreadySolved: () => "solved" as const,
						Solved: () => "solved" as const,
					})}
					label="Solution"
					action={
						hasInput ? (
							<div className="flex items-center gap-1">
								{PillarSolverStatus.$is("Solved")(status) ? (
									<CopyCodeButton
										value={formatPillarShots(status.shots)}
										label="Copy shot counts"
									/>
								) : null}
								<SolverResetButton
									onClick={() => dispatch(PillarSolverMessage.Reset())}
									className="h-6 px-2 text-xs"
								/>
							</div>
						) : null
					}
				>
					{PillarSolverStatus.$match(status, {
						Idle: () => (
							<p className="text-center text-sm text-muted-foreground">
								Set the blocks to their in-game facings.
							</p>
						),
						Unsolvable: () => (
							<p className="text-center text-sm text-amber-800 dark:text-amber-200">
								Check each block’s facing.
							</p>
						),
						AlreadySolved: () => (
							<div className="flex items-center justify-center gap-2 text-center text-sm text-foreground">
								<CheckCircle2Icon className="size-4 shrink-0 text-primary" />
								<span>Already solved. Every block faces front.</span>
							</div>
						),
						Solved: ({ shots }) => (
							<ul className="list-none space-y-1.5 pl-0">
								{Arr.map(pillarShotList(shots), shot => (
									<li
										key={shot.id}
										className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-sm dark:bg-background/40"
									>
										<span className="font-medium text-foreground">Shoot {shot.label}</span>
										<span className="rounded-md bg-primary/15 px-2 py-0.5 font-mono text-xs font-bold text-primary tabular-nums">
											{shot.count}×
										</span>
									</li>
								))}
							</ul>
						),
					})}
				</SolverResult>
			</CardContent>
		</SolverCard>
	)
}
