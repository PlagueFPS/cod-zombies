import { cn } from "cn"
import { Array as Arr, Option } from "effect"
import { Html } from "effect/ui/html"
import {
	CopyCodeButton,
	SolverCard,
	SolverHeader,
	SolverPrompt,
	SolverResult,
	SolverResultReset,
} from "@/components/solvers/solver-primitives"
import { CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import {
	formatValveSettings,
	hasValveSelection,
	initialValves,
	selectableLocations,
	updateValves,
	ValveMessage,
	ValveModel,
	valveSettings,
} from "@/solvers/gk-valves"

/** Lists the pressure of each Gorod Krovi valve between the green light and the pink cylinder. */
export const GkValve = Html.component({
	name: "GkValve",
	model: ValveModel,
	message: ValveMessage,
	restore: false,
}).make({
	init: () => initialValves,
	update: ($, message) => updateValves($.model, message),
	view: (h, values) => {
		const settings = valveSettings(values)
		const solved = settings.length > 0

		return SolverCard(h, { class: "max-w-xl" }).children(
			SolverHeader(h, {
				title: "Valve Pressure Solver",
				description: "Select the Green Light start location and Pink Cylinder end location.",
			}),
			CardContent(h, { class: "space-y-4 px-5" }).children(
				h.div.class("grid grid-cols-1 gap-3 sm:grid-cols-2").children(
					h.div.class("space-y-1.5").children(
						Label(h, {
							class: "inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground",
						})
							.attr("for", "gk-green-valve")
							.children(
								h.span.class("size-2 rounded-full bg-valve-green").attr("aria-hidden", "true"),
								"Green Light (Start)",
							),
						Select(h, {
							id: "gk-green-valve",
							value: values.green,
							options: selectableLocations(values.pink),
							placeholder: "Select Green Light Location",
							onPick: location => ValveMessage.GreenSelected({ location }),
							class: "mb-1.5 w-full",
						}),
					),
					h.div.class("space-y-1.5").children(
						Label(h, {
							class: "inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground",
						})
							.attr("for", "gk-pink-valve")
							.children(
								h.span.class("size-2 rounded-full bg-valve-pink").attr("aria-hidden", "true"),
								"Pink Cylinder (End)",
							),
						Select(h, {
							id: "gk-pink-valve",
							value: values.pink,
							options: selectableLocations(values.green),
							placeholder: "Select Pink Cylinder Location",
							onPick: location => ValveMessage.PinkSelected({ location }),
							class: "mb-1.5 w-full",
						}),
					),
				),
				SolverResult(h, {
					tone: solved ? "solved" : "idle",
					label: "Valve Settings",
					actions: hasValveSelection(values)
						? [
								solved &&
									CopyCodeButton(h, {
										props: { value: formatValveSettings(settings), label: "Copy valve settings" },
									}),
								SolverResultReset(h).on("click", ValveMessage.Reset()),
							]
						: [],
					content: solved
						? h.ul.class("grid list-none grid-cols-1 gap-2 pl-0 sm:grid-cols-2").children(
								...Arr.map(settings, ({ name, pressure }) => {
									const isGreen = name === values.green
									const isPink = Option.isNone(pressure)

									return h.li
										.class(
											cn(
												"flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
												isPink
													? "border-valve-pink/35 bg-valve-pink/10"
													: "border-border/70 bg-background/70 dark:bg-background/40",
											),
										)
										.children(
											h.span
												.class("flex items-center gap-2 font-medium text-foreground")
												.children(
													(isGreen || isPink) &&
														h.span
															.class(
																cn(
																	"size-2 shrink-0 rounded-full",
																	isGreen ? "bg-valve-green" : "bg-valve-pink",
																),
															)
															.attr("aria-hidden", "true"),
													h.span
														.class(
															cn(
																isGreen && "text-valve-green-foreground",
																isPink && "text-valve-pink-foreground",
															),
														)
														.children(name),
												),
											Option.match(pressure, {
												onNone: () =>
													h.span
														.class(
															"inline-flex items-center rounded-md bg-valve-pink/15 px-2 py-0.5 text-xs font-semibold text-valve-pink-foreground",
														)
														.children("Cylinder"),
												onSome: value =>
													h.span
														.class(
															"inline-flex min-w-7 items-center justify-center rounded-md bg-primary/15 px-2 py-0.5 font-mono text-sm font-bold text-primary tabular-nums",
														)
														.children(String(value)),
											}),
										)
								}),
							)
						: SolverPrompt(h).children(
								"Pick both valve locations to calculate the pressure settings.",
							),
				}),
			),
		)
	},
})
