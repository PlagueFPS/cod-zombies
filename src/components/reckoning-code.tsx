import { cn } from "cn"
import { Array as Arr, Option, Predicate, String as Str } from "effect"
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
import {
	ELEMENT_LETTERS,
	elementCode,
	ElementSolverMessage,
	initialElementSolver,
	isLetterDisabled,
	matchElement,
	updateElementSolver,
} from "@/solvers/reckoning-element"

export default function ReckoningCode() {
	const [selectedLetters, dispatch] = useReducer(updateElementSolver, initialElementSolver)
	const element = matchElement(selectedLetters)
	const [firstLetter] = selectedLetters

	return (
		<SolverCard className="max-w-xl">
			<SolverHeader
				title="Element Keypad Code"
				description="Select 1 or 2 element initials from your game to reveal the 3-digit atomic code."
			/>
			<CardContent className="space-y-5 px-5">
				<div
					className="mx-auto grid w-fit grid-cols-6 gap-2 sm:grid-cols-8"
					role="group"
					aria-label="Element initials"
				>
					{Arr.map(ELEMENT_LETTERS, letter => {
						const isSelected = selectedLetters.includes(letter)
						const disabled = isLetterDisabled(selectedLetters, letter)

						return (
							<Toggle
								key={letter}
								variant="outline"
								pressed={isSelected}
								disabled={disabled}
								onClick={() => dispatch(ElementSolverMessage.LetterToggled({ letter }))}
								aria-label={`Select ${letter}`}
								className={cn(
									"size-10 rounded-xl border-border/80 bg-background/60 font-mono text-base font-semibold uppercase sm:size-11",
									"hover:border-foreground/25 hover:bg-muted/60",
									isSelected &&
										"border-primary/70 bg-primary/12 text-primary shadow-xs ring-1 ring-primary/30 hover:bg-primary/15 aria-pressed:border-primary/70 aria-pressed:bg-primary/12 aria-pressed:text-primary data-[state=on]:bg-primary/12",
									disabled && "opacity-30",
								)}
							>
								{letter}
							</Toggle>
						)
					})}
				</div>

				<SolverResult
					tone={Option.isSome(element) ? "solved" : "idle"}
					label="Your Code"
					action={
						selectedLetters.length > 0 ? (
							<div className="flex items-center gap-1">
								{Option.isSome(element) ? (
									<CopyCodeButton value={elementCode(element.value)} />
								) : null}
								<SolverResetButton
									onClick={() => dispatch(ElementSolverMessage.Reset())}
									className="h-6 px-2 text-xs"
								/>
							</div>
						) : null
					}
				>
					{Option.match(element, {
						onSome: match => (
							<div className="flex flex-col items-center gap-1 py-0.5 text-center">
								<span className="text-xs font-medium tracking-wide text-muted-foreground capitalize">
									{match.initials} &middot; {match.id}
								</span>
								<span className="font-mono text-3xl font-bold tracking-[0.22em] text-foreground tabular-nums">
									{elementCode(match)}
								</span>
							</div>
						),
						onNone: () => (
							<p className="text-center text-sm text-muted-foreground">
								{Predicate.isNotUndefined(firstLetter)
									? `Selected ${Str.toUpperCase(firstLetter)}. Pick the second letter if your element has two.`
									: "Pick the letter(s) of the periodic element."}
							</p>
						),
					})}
				</SolverResult>
			</CardContent>
		</SolverCard>
	)
}
