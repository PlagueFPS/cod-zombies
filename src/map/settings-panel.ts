import type { Drawn } from "@/types/view"
import { Array as Arr, Option, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { CornerUpLeft } from "lucide"
import { Icon } from "@/components/icon"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs } from "@/components/ui/tabs"
import { Tooltip } from "@/components/ui/tooltip"
import { DEFAULT_SETTINGS, MapSettings, SettingsTab } from "@/map/settings"

/** What the panel asks of the map, which owns the draft and whether the panel is open. */
export const SettingsPanelEvents = UiSchema.TaggedEnum({
	RequestedOpen: {},
	SelectedTab: { tab: SettingsTab },
	ChangedDraft: { draft: MapSettings },
	Canceled: {},
	Saved: {},
})

type Event = typeof SettingsPanelEvents.Type

type Toggle = {
	[Key in keyof MapSettings]: MapSettings[Key] extends boolean ? Key : never
}[keyof MapSettings]

/**
 * The map's settings, which the map loads with their first open. The map shows marker changes as
 * they're made, so they're judged where they apply. The rest applies on Save.
 */
export const SettingsPanel = Html.component({
	name: "SettingsPanel",
	props: Schema.Struct({
		open: Schema.Boolean,
		/** The only tab a phone shows. Null on a wider screen, which has room for all of them. */
		tab: Schema.NullOr(SettingsTab),
		/** The settings as changed in the panel, not saved yet. */
		draft: MapSettings,
	}),
	model: Schema.Struct({}),
	message: SettingsPanelEvents,
	events: SettingsPanelEvents,
	restore: false,
}).make({
	init: () => ({}),
	update: ($, event) => $.emit(event),
	view: h => {
		const { open, tab, draft } = h.props

		const change = (patch: Partial<MapSettings>): Event =>
			SettingsPanelEvents.ChangedDraft({ draft: { ...draft, ...patch } })

		const onCancel = SettingsPanelEvents.Canceled()

		const name = (id: string, field: keyof MapSettings, label: string) =>
			h.div.class("relative flex items-center gap-2").children(
				Label(h, { class: "text-base after:absolute after:inset-0" })
					.attr("for", id)
					.children(label),
				draft[field] !== DEFAULT_SETTINGS[field] &&
					Tooltip(h, {
						key: id,
						side: "right",
						trigger: h.button
							.class(
								"relative cursor-pointer rounded-sm text-foreground/60 transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
							)
							.attrs({ type: "button", "aria-label": `Reset ${label} to Default` })
							.on("click", change({ [field]: DEFAULT_SETTINGS[field] }))
							.children(Icon(h, CornerUpLeft, "size-4")),
						content: "Reset to default",
					}),
			)

		const amount = (
			id: string,
			field: "iconSize" | "opacity",
			label: string,
			shown: string,
			range: { readonly min: number; readonly max: number; readonly step: number },
		) =>
			h.div.class("space-y-2").children(
				h.div
					.class("flex items-center justify-between")
					.children(
						name(id, field, label),
						h.span.class("text-sm text-muted-foreground tabular-nums").children(shown),
					),
				Slider(h, {
					id,
					value: draft[field],
					...range,
					onMove: value => change({ [field]: value }),
				}),
			)

		const toggle = (id: string, field: Toggle, label: string, description: string) =>
			h.div.class("flex items-center justify-between gap-4").children(
				h.div
					.class("flex flex-col justify-center")
					.children(
						name(id, field, label),
						h.p.class("text-sm text-muted-foreground").children(description),
					),
				Switch(h, {
					id,
					checked: draft[field],
					onToggle: checked => change({ [field]: checked }),
				}),
			)

		const rows: Record<SettingsTab, ReadonlyArray<Drawn<Event>>> = {
			Markers: [
				amount("icon-size", "iconSize", "Icon Size", `${draft.iconSize}px`, {
					min: 16,
					max: 64,
					step: 4,
				}),
				amount("icon-opacity", "opacity", "Opacity", `${Math.round(draft.opacity * 100)}%`, {
					min: 0,
					max: 1,
					step: 0.05,
				}),
				toggle(
					"group-markers",
					"groupMarkers",
					"Group Nearby Markers",
					"Markers that would overlap show as a count.",
				),
			],
			Animations: [
				toggle(
					"disable-zoom-animation",
					"disableZoomAnimation",
					"Disable Zoom Animation",
					"When zooming in or out.",
				),
				toggle(
					"disable-fly-to-animation",
					"disableFlyToAnimation",
					"Disable Flying Animation",
					"When the map moves to a marker you click.",
				),
				toggle(
					"disable-popup-animation",
					"disablePopupAnimation",
					"Disable Popup Animation",
					"When a marker's popup opens or closes.",
				),
			],
			Controls: [
				toggle("pan-buttons", "panButtons", "Show Pan Buttons", "Moves the map without dragging."),
			],
		}

		const settings =
			tab === null
				? Arr.flatMap(SettingsTab.literals, (title, index) => [
						index > 0 && Separator(h).key(`before ${title}`),
						h.section
							.key(title)
							.class("space-y-4")
							.children(
								h.h3.class("text-xs font-medium text-muted-foreground").children(title),
								...rows[title],
							),
					])
				: Tabs(h, {
						label: "Settings",
						value: tab,
						tabs: Arr.map(SettingsTab.literals, title => ({ value: title, label: title })),
						onSelect: value =>
							Arr.findFirst(SettingsTab.literals, title => title === value).pipe(
								Option.map(tab => SettingsPanelEvents.SelectedTab({ tab })),
								Option.getOrUndefined,
							),
						class: "gap-4",
						listClass: "grid w-full grid-cols-3",
						// As tall as the tallest tab, so the buttons below stay put.
						panelClass: "min-h-48 space-y-4",
						panel: rows[tab],
					})

		return Dialog(h, {
			key: "settings",
			open,
			onToggle: open => (open ? SettingsPanelEvents.RequestedOpen() : onCancel),
			title: "Interactive Map Settings",
			description: "Marker changes show on the map as you make them. The rest applies on save.",
			// No blur behind it, so the markers it previews stay clear.
			backdropClass: "supports-backdrop-filter:backdrop-blur-none",
			class: "max-h-[calc(100svh-2rem)] overflow-y-auto",
			content: h.div.class("contents").children(
				settings,
				h.div
					.class(
						"-mx-4 -mb-4 flex items-center justify-between gap-2 rounded-b-xl border-t bg-muted/50 p-4",
					)
					.children(
						h.div
							.class("mr-auto flex items-center gap-1 text-sm text-muted-foreground max-xl:hidden")
							.children("Keyboard Shortcut:", Shortcut(h, { keys: "?" })),
						...Arr.map(
							[
								{ label: "Cancel", variant: "destructive", message: onCancel },
								{ label: "Save", variant: "default", message: SettingsPanelEvents.Saved() },
							] as const,
							({ label, variant, message }) =>
								Button(h, { variant }).key(label).on("click", message).children(label),
						),
					),
			),
		})
	},
})
