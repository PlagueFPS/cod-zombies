import { cn } from "cn"
import { Array as Arr, Option } from "effect"
import { useReducer } from "react"
import {
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverResetButton,
	SolverResult,
} from "@/components/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Toggle } from "@/components/ui/toggle"
import { codeWords } from "@/data/shattered-veil-codes"
import {
	ChalkboardMessage,
	chalkboardStatus,
	ChalkboardStatus,
	initialChalkboard,
	LETTER_GROUPS,
	updateChalkboard,
} from "@/solvers/shattered-veil-code"

export default function ShatteredVeilCode() {
	const [model, dispatch] = useReducer(updateChalkboard, initialChalkboard)
	const status = chalkboardStatus(model)

	return (
		<SolverCard className="max-w-lg">
			<SolverHeader
				title="Keypad Code Generator"
				description="Select your code word and top-left chalkboard letter group."
			/>
			<CardContent className="space-y-5 px-5">
				<div className="space-y-2">
					<h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
						Code Words
					</h3>
					<div className="grid grid-cols-2 gap-2">
						{Arr.map(codeWords, word => {
							const isSelected = Option.contains(model.codeWord, word)

							return (
								<Toggle
									key={word}
									variant="outline"
									pressed={isSelected}
									onPressedChange={pressed =>
										dispatch(ChalkboardMessage.CodeWordToggled({ codeWord: word, pressed }))
									}
									className={cn(
										"h-10 w-full rounded-xl border-border/80 bg-background/60 font-mono text-sm font-semibold tracking-wider",
										"hover:border-foreground/25 hover:bg-muted/60",
										isSelected &&
											"border-primary/70 bg-primary/12 text-primary shadow-xs ring-1 ring-primary/30 hover:bg-primary/15 aria-pressed:border-primary/70 aria-pressed:bg-primary/12 aria-pressed:text-primary data-[state=on]:bg-primary/12",
									)}
								>
									{word}
								</Toggle>
							)
						})}
					</div>
				</div>

				<div className="space-y-2">
					<h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
						Letter Groups
					</h3>
					<div className="grid grid-cols-2 gap-2">
						{Arr.map(LETTER_GROUPS, group => {
							const isSelected = Option.contains(model.letterGroup, group)

							return (
								<Toggle
									key={group}
									variant="outline"
									pressed={isSelected}
									onPressedChange={pressed =>
										dispatch(ChalkboardMessage.LetterGroupToggled({ letterGroup: group, pressed }))
									}
									className={cn(
										"h-10 w-full rounded-xl border-border/80 bg-background/60 font-mono text-sm font-semibold tracking-wider",
										"hover:border-foreground/25 hover:bg-muted/60",
										isSelected &&
											"border-primary/70 bg-primary/12 text-primary shadow-xs ring-1 ring-primary/30 hover:bg-primary/15 aria-pressed:border-primary/70 aria-pressed:bg-primary/12 aria-pressed:text-primary data-[state=on]:bg-primary/12",
									)}
								>
									{group}
								</Toggle>
							)
						})}
					</div>
				</div>

				<SolverResult
					tone={ChalkboardStatus.$is("Solved")(status) ? "solved" : "idle"}
					label="Your Code"
					action={
						ChalkboardStatus.$is("Empty")(status) ? null : (
							<div className="flex items-center gap-1">
								{ChalkboardStatus.$is("Solved")(status) ? (
									<CopyCodeButton value={status.code} />
								) : null}
								<SolverResetButton
									onClick={() => dispatch(ChalkboardMessage.Reset())}
									className="h-6 px-2 text-xs"
								/>
							</div>
						)
					}
				>
					{ChalkboardStatus.$match(status, {
						Empty: () => <ChalkboardPrompt>Select one option from each group.</ChalkboardPrompt>,
						NeedsLetterGroup: () => (
							<ChalkboardPrompt>Now select your chalkboard letter group.</ChalkboardPrompt>
						),
						NeedsCodeWord: () => <ChalkboardPrompt>Now select your code word.</ChalkboardPrompt>,
						Solved: ({ code }) => (
							<div className="flex items-center justify-center py-1">
								<code className="font-mono text-3xl font-bold tracking-[0.22em] text-foreground tabular-nums">
									{code}
								</code>
							</div>
						),
					})}
				</SolverResult>
			</CardContent>
		</SolverCard>
	)
}

function ChalkboardPrompt({ children }: { children: string }) {
	return <p className="text-center text-sm text-muted-foreground">{children}</p>
}
