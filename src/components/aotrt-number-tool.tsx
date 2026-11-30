import type { AotrtTvColorRow } from "@/utils/aotrt-o-number"
import { Match, Option } from "effect"
import { useEffect, useReducer } from "react"
import {
	SolverCard,
	SolverHeader,
	SolverNumberInput,
	SolverResetButton,
	SolverResult,
} from "@/components/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
	AotrtNumberMessage,
	aotrtNumberStatus,
	AotrtNumberStatus,
	hasAnyAotrtNumber,
	initialAotrtNumber,
	solvedONumber,
	updateAotrtNumber,
} from "@/solvers/aotrt-number"
import { writeAotrtONumber } from "@/utils/aotrt-o-number-storage"

export default function AotrtNumberTool() {
	const [values, dispatch] = useReducer(updateAotrtNumber, initialAotrtNumber)
	const status = aotrtNumberStatus(values)
	const oNumber = solvedONumber(status)

	useEffect(() => {
		if (Option.isNone(oNumber)) return
		writeAotrtONumber(oNumber.value)
	}, [oNumber])

	return (
		<SolverCard className="max-w-md">
			<SolverHeader
				title="Get your O Number and TV Color"
				description="Enter the M number from the lab and the top number on Elvira’s TV."
			/>
			<CardContent className="space-y-4 px-5">
				<div className="grid grid-cols-2 gap-3">
					<div className="flex flex-col items-center gap-1.5">
						<Label
							htmlFor="aotrt-m"
							className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
						>
							M number
						</Label>
						<SolverNumberInput
							id="aotrt-m"
							name="m"
							label="M number"
							value={values.m}
							onValueChange={value => dispatch(AotrtNumberMessage.MChanged({ value }))}
							placeholder="7"
							min={1}
							step={1}
						/>
					</div>
					<div className="flex flex-col items-center gap-1.5">
						<Label
							htmlFor="aotrt-top-tv-number"
							className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
						>
							Top TV number
						</Label>
						<SolverNumberInput
							id="aotrt-top-tv-number"
							name="topTvNumber"
							label="Top TV number"
							value={values.topTvNumber}
							onValueChange={value => dispatch(AotrtNumberMessage.TopTvNumberChanged({ value }))}
							placeholder="61"
							min={1}
							step={1}
						/>
					</div>
				</div>

				<SolverResult
					tone={AotrtNumberStatus.$match(status, {
						Incomplete: () => "idle" as const,
						Invalid: () => "error" as const,
						Solved: () => "solved" as const,
					})}
					label="Result"
					action={
						hasAnyAotrtNumber(values) ? (
							<SolverResetButton
								onClick={() => dispatch(AotrtNumberMessage.Reset())}
								className="h-6 px-2 text-xs"
							/>
						) : null
					}
				>
					{AotrtNumberStatus.$match(status, {
						Solved: ({ result }) => (
							<div className="grid grid-cols-2 gap-2.5 text-center">
								<div className="rounded-lg border border-border/60 bg-background/70 px-3 py-2.5 dark:bg-background/40">
									<p className="text-xs font-medium text-muted-foreground">
										O number<span className="sr-only"> = </span>
										<span className="mt-0.5 block font-mono text-2xl font-bold text-foreground tabular-nums">
											{result.oNumber}
										</span>
									</p>
								</div>
								<div className="rounded-lg border border-border/60 bg-background/70 px-3 py-2.5 dark:bg-background/40">
									<p className="text-xs font-medium text-muted-foreground">
										TV Color<span className="sr-only"> = </span>
										<span className="mt-0.5 block text-2xl font-bold text-foreground">
											{tvColorLabel(result.tvColor.row)}
										</span>
									</p>
								</div>
							</div>
						),
						Invalid: () => (
							<p className="text-center text-sm text-muted-foreground">
								Enter positive whole numbers
							</p>
						),
						Incomplete: () => (
							<p className="text-center text-sm text-muted-foreground">
								Enter your M and top TV numbers
							</p>
						),
					})}
				</SolverResult>
			</CardContent>
		</SolverCard>
	)
}

const tvColorLabel = (row: AotrtTvColorRow) =>
	Match.value(row).pipe(
		Match.when("top", () => "Top"),
		Match.when("middle", () => "Middle"),
		Match.when("bottom", () => "Bottom"),
		Match.exhaustive,
	)
