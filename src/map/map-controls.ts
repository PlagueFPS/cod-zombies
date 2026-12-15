import type { Slot } from "@/types/view"
import type { Html } from "effect/ui/html"
import type { IconNode } from "lucide"
import { cn } from "cn"
import { Array as Arr } from "effect"
import {
	ArrowDown,
	ArrowLeft,
	ArrowRight,
	ArrowUp,
	RotateCcw,
	Settings,
	ZoomIn,
	ZoomOut,
} from "lucide"
import { Icon } from "@/components/icon"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button } from "@/components/ui/button"
import { Tooltip } from "@/components/ui/tooltip"

interface MapControlsOptions<M> {
	readonly atMin: boolean
	readonly atMax: boolean
	readonly panButtons: boolean
	readonly onSettings: M
	/** The pointer or focus reached the settings button, so the settings are likely needed next. */
	readonly onApproachSettings: M
}

const PAN_BUTTONS: ReadonlyArray<{
	readonly action: string
	readonly label: string
	readonly icon: IconNode
	readonly place: string
}> = [
	{ action: "pan-up", label: "Pan Up", icon: ArrowUp, place: "col-start-2 row-start-1" },
	{ action: "pan-left", label: "Pan Left", icon: ArrowLeft, place: "col-start-1 row-start-2" },
	{ action: "pan-right", label: "Pan Right", icon: ArrowRight, place: "col-start-3 row-start-2" },
	{ action: "pan-down", label: "Pan Down", icon: ArrowDown, place: "col-start-2 row-start-3" },
]

/** The buttons over the map. The map itself runs each `data-map-action`, from the view on screen. */
export const MapControls = <M>(
	h: Html.H<M>,
	{ atMin, atMax, panButtons, onSettings, onApproachSettings }: MapControlsOptions<M>,
) => {
	// The stack rounds its ends by hand. A `:first-child`/`:last-child` variant would make the browser
	// restyle the whole page each time an element is added to `<body>`.
	const control = (
		label: string,
		icon: IconNode,
		edge: "first" | "middle" | "last",
		content: Slot<M> = label,
	) => {
		const button = Button(h, {
			variant: "outline",
			size: "icon-lg",
			// Quick taps step the map, and must not zoom the page as a double tap.
			class: cn(
				"w-full touch-manipulation rounded-none border-t-0 focus-visible:relative focus-visible:z-10 aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground/50 aria-disabled:active:scale-100",
				edge === "first" && "rounded-t-lg border-t",
				edge === "last" && "rounded-b-lg",
			),
		})
			.attr("aria-label", label)
			.children(Icon(h, icon, "size-4"))

		return {
			button,
			draw: (trigger: typeof button) =>
				h.div.key(label).children(
					Tooltip(h, {
						key: label,
						side: "left",
						trigger,
						content,
					}),
				),
		}
	}

	const action = (
		name: string,
		label: string,
		icon: IconNode,
		edge: "first" | "middle",
		isDisabled = false,
	) => {
		const { button, draw } = control(label, icon, edge)

		return draw(
			button.attrs({ "data-map-action": name, "aria-disabled": isDisabled ? "true" : undefined }),
		)
	}

	const settings = control(
		"Map Settings. Keyboard Shortcut: ?",
		Settings,
		"last",
		TooltipShortcut(h, { label: "Map Settings", keys: "?" }),
	)

	return h.div.class("contents").children(
		h.div
			.class("absolute top-4 right-4 z-10 w-10 rounded-lg bg-background md:w-9")
			.attrs({ role: "group", "aria-label": "Map controls" })
			.children(
				action("zoom-in", "Zoom In", ZoomIn, "first", atMax),
				action("zoom-out", "Zoom Out", ZoomOut, "middle", atMin),
				action("reset", "Reset Zoom", RotateCcw, "middle"),
				settings.draw(
					settings.button
						.on("click", onSettings)
						.on("pointerenter", onApproachSettings)
						.on("focus", onApproachSettings),
				),
			),
		panButtons &&
			h.div
				.class("absolute right-4 bottom-8 z-10 grid grid-cols-3")
				.attrs({ role: "group", "aria-label": "Pan the map" })
				.children(
					...Arr.map(PAN_BUTTONS, ({ action, label, icon, place }) =>
						Button(h, {
							variant: "outline",
							size: "icon-lg",
							class: `${place} touch-manipulation bg-background dark:bg-popover dark:hover:bg-background`,
						})
							.key(action)
							.attrs({ "aria-label": label, "data-map-action": action })
							.children(Icon(h, icon, "size-4")),
					),
				),
	)
}
