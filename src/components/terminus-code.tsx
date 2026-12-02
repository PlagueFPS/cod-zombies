import { Array as Arr, String as Str } from "effect"
import { useReducer } from "react"
import {
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverNumberInput,
	SolverResetButton,
	SolverResult,
} from "@/components/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
	formatTerminusCode,
	hasAnyTerminusValue,
	initialTerminus,
	TERMINUS_FIELDS,
	TerminusMessage,
	terminusStatus,
	TerminusStatus,
	updateTerminus,
} from "@/solvers/terminus-code"

export default function TerminusCode() {
	const [values, dispatch] = useReducer(updateTerminus, initialTerminus)
	const status = terminusStatus(values)

	return (
		<SolverCard className="max-w-md">
			<SolverHeader
				title="Terminus Terminal Code"
				description="Enter the X, Y, and Z values from the sticky notes and chalkboard."
			/>
			<CardContent className="space-y-4 px-5">
				<div className="grid grid-cols-3 gap-3">
					{Arr.map(TERMINUS_FIELDS, letter => (
						<div key={letter} className="flex flex-col items-center gap-1.5">
							<Label
								htmlFor={letter}
								className="text-xs font-semibold tracking-wider text-muted-foreground uppercase"
							>
								{letter}
							</Label>
							<SolverNumberInput
								id={letter}
								name={letter}
								label={Str.toUpperCase(letter)}
								value={values[letter]}
								onValueChange={value =>
									dispatch(TerminusMessage.ValueChanged({ field: letter, value }))
								}
								placeholder="00"
								min={0}
								max={99}
								step={1}
							/>
						</div>
					))}
				</div>

				<SolverResult
					tone={TerminusStatus.$match(status, {
						Incomplete: () => "idle" as const,
						Invalid: () => "error" as const,
						Solved: () => "solved" as const,
					})}
					label="Your Code"
					action={
						hasAnyTerminusValue(values) ? (
							<div className="flex items-center gap-1">
								{TerminusStatus.$is("Solved")(status) ? (
									<CopyCodeButton value={formatTerminusCode(status.answers)} />
								) : null}
								<SolverResetButton
									onClick={() => dispatch(TerminusMessage.Reset())}
									className="h-6 px-2 text-xs"
								/>
							</div>
						) : null
					}
				>
					{TerminusStatus.$match(status, {
						Incomplete: () => (
							<p className="text-center text-sm text-muted-foreground">
								Enter your X, Y, and Z values above.
							</p>
						),
						Invalid: () => (
							<p className="text-center text-sm text-destructive">
								Enter positive 1 or 2 digit whole numbers (0–99).
							</p>
						),
						Solved: ({ answers }) => (
							<div className="grid grid-cols-3 gap-2">
								{Arr.map(answers, answer => (
									<div
										key={answer.key}
										className="flex flex-col items-center rounded-lg border border-border/60 bg-background/70 px-2 py-2 dark:bg-background/40"
									>
										<span className="font-mono text-[10px] text-muted-foreground">
											{answer.formula}
										</span>
										<span className="font-mono text-2xl font-bold text-foreground tabular-nums">
											{answer.value}
										</span>
									</div>
								))}
							</div>
						),
					})}
				</SolverResult>
			</CardContent>
		</SolverCard>
	)
}
