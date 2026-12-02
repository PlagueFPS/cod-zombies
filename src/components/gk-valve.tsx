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
import { Label } from "@/components/ui/label"
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import {
	formatValveSettings,
	hasValveSelection,
	initialValves,
	selectableLocations,
	updateValves,
	ValveMessage,
	valveSettings,
} from "@/solvers/gk-valves"
import { slugify } from "@/utils/shared-functions"

export default function GKValve() {
	const [values, dispatch] = useReducer(updateValves, initialValves)
	const settings = valveSettings(values)

	const handleGreenValueChange = (location: string | null) => {
		if (Predicate.isNull(location) || Str.isEmpty(location)) return
		dispatch(ValveMessage.GreenSelected({ location }))
	}

	const handlePinkValueChange = (location: string | null) => {
		if (Predicate.isNull(location) || Str.isEmpty(location)) return
		dispatch(ValveMessage.PinkSelected({ location }))
	}

	return (
		<SolverCard className="max-w-xl">
			<SolverHeader
				title="Valve Pressure Solver"
				description="Select the Green Light start location and Pink Cylinder end location."
			/>
			<CardContent className="space-y-4 px-5">
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div className="space-y-1.5">
						<Label
							htmlFor="gk-green-valve"
							className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
						>
							<span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
							Green Light (Start)
						</Label>
						<Select value={values.green} onValueChange={handleGreenValueChange}>
							<SelectTrigger id="gk-green-valve" className="h-9 w-full">
								<SelectValue placeholder="Select Green Light Location" />
							</SelectTrigger>
							<SelectContent>
								<SelectGroup>
									{Arr.map(selectableLocations(values.pink), location => (
										<SelectItem key={`green-valve-${slugify(location)}`} value={location}>
											{location}
										</SelectItem>
									))}
								</SelectGroup>
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-1.5">
						<Label
							htmlFor="gk-pink-valve"
							className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
						>
							<span className="size-2 rounded-full bg-pink-500" aria-hidden="true" />
							Pink Cylinder (End)
						</Label>
						<Select value={values.pink} onValueChange={handlePinkValueChange}>
							<SelectTrigger id="gk-pink-valve" className="h-9 w-full">
								<SelectValue placeholder="Select Pink Cylinder Location" />
							</SelectTrigger>
							<SelectContent>
								<SelectGroup>
									{Arr.map(selectableLocations(values.green), location => (
										<SelectItem key={`pink-valve-${slugify(location)}`} value={location}>
											{location}
										</SelectItem>
									))}
								</SelectGroup>
							</SelectContent>
						</Select>
					</div>
				</div>

				<SolverResult
					tone={settings.length > 0 ? "solved" : "idle"}
					label="Valve Settings"
					action={
						hasValveSelection(values) ? (
							<div className="flex items-center gap-1">
								{settings.length > 0 ? (
									<CopyCodeButton
										value={formatValveSettings(settings)}
										label="Copy valve settings"
									/>
								) : null}
								<SolverResetButton
									onClick={() => dispatch(ValveMessage.Reset())}
									className="h-6 px-2 text-xs"
								/>
							</div>
						) : null
					}
				>
					{settings.length > 0 ? (
						<ul className="grid list-none grid-cols-1 gap-2 pl-0 sm:grid-cols-2">
							{Arr.map(settings, location => {
								const isGreen = location.name === values.green

								const hasNumber = Option.isSome(location.pressure)

								return (
									<li
										key={`valve-${slugify(location.name)}`}
										className={cn(
											"flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
											hasNumber
												? "border-border/70 bg-background/70 dark:bg-background/40"
												: "border-pink-500/35 bg-pink-500/10",
										)}
									>
										<span className="flex items-center gap-2 font-medium text-foreground">
											{isGreen ? (
												<span
													className="size-2 shrink-0 rounded-full bg-emerald-500"
													aria-hidden="true"
												/>
											) : !hasNumber ? (
												<span
													className="size-2 shrink-0 rounded-full bg-pink-500"
													aria-hidden="true"
												/>
											) : null}
											<span
												className={cn(
													isGreen && "text-emerald-700 dark:text-emerald-400",
													!hasNumber && "text-pink-700 dark:text-pink-400",
												)}
											>
												{location.name}
											</span>
										</span>
										{Option.isSome(location.pressure) ? (
											<span className="inline-flex min-w-7 items-center justify-center rounded-md bg-primary/15 px-2 py-0.5 font-mono text-sm font-bold text-primary tabular-nums">
												{location.pressure.value}
											</span>
										) : (
											<span className="inline-flex items-center rounded-md bg-pink-500/15 px-2 py-0.5 text-xs font-semibold text-pink-700 dark:text-pink-300">
												Cylinder
											</span>
										)}
									</li>
								)
							})}
						</ul>
					) : (
						<p className="text-center text-sm text-muted-foreground">
							Pick both valve locations to calculate the pressure settings.
						</p>
					)}
				</SolverResult>
			</CardContent>
		</SolverCard>
	)
}
