import { Array as Arr, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Dialog, Slider, Switch } from "effect/ui/kit"
import { DEFAULT_SETTINGS, MapSettings, Settings } from "./settings"

type Toggle =
	| "groupMarkers"
	| "popupColors"
	| "animatePopups"
	| "animateZoom"
	| "animateFlyTo"
	| "panButtons"

const TOGGLES: ReadonlyArray<{ readonly field: Toggle; readonly label: string }> = [
	{ field: "groupMarkers", label: "Group nearby markers" },
	{ field: "popupColors", label: "Color popups by category" },
	{ field: "animatePopups", label: "Animate popups" },
	{ field: "animateZoom", label: "Animate zoom" },
	{ field: "animateFlyTo", label: "Glide to opened markers" },
	{ field: "panButtons", label: "Show pan buttons" },
]

const SettingsMessage = UiSchema.TaggedEnum({
	RequestedOpen: {},
	RequestedClose: {},
	Changed: { settings: MapSettings },
	ClickedReset: {},
})

const firstValue = (value: number | ReadonlyArray<number>): number => Arr.ensure(value)[0] ?? 0

/**
 * The map settings. Each change applies at once and is saved in the browser, so there is
 * nothing to submit.
 */
export const MapSettingsDialog = Html.component({
	name: "MapSettingsDialog",
	model: Schema.Struct({ open: Schema.Boolean }),
	message: SettingsMessage,
	reads: { settings: Settings },
}).make({
	init: () => ({ open: false }),
	update: {
		RequestedOpen: $ => $.evolve({ open: true }),
		RequestedClose: $ => $.evolve({ open: false }),
		Changed: ($, { settings }) => $.run(Settings.set(settings)),
		ClickedReset: $ => $.run(Settings.set(DEFAULT_SETTINGS)),
	},
	view: (h, model) => {
		const settings = h.reads.settings

		const change = (patch: Partial<MapSettings>) =>
			SettingsMessage.Changed({ settings: { ...settings, ...patch } })

		const toggle = ({ field, label }: (typeof TOGGLES)[number]) =>
			h.li.key(field).children(
				Switch(h, {
					props: { checked: settings[field] },
					onToggle: ({ checked }) => change({ [field]: checked }),
					view: parts =>
						h.label
							.class("map-filter")
							.children(
								h.span.class("flex-1").children(label),
								parts
									.root(h.button.class("map-switch"))
									.children(parts.thumb(h.span.class("map-switch-thumb"))),
							),
				}),
			)

		const slider = (
			key: string,
			label: string,
			value: number,
			range: { readonly min: number; readonly max: number; readonly step: number },
			show: (value: number) => string,
			set: (value: number) => Partial<MapSettings>,
		) =>
			Slider(h, {
				key,
				props: { value, ...range },
				onEmit: {
					Moved: ({ value }) => change(set(firstValue(value))),
					Committed: () => undefined,
				},
				view: parts =>
					parts.root(h.div.class("map-slider")).children(
						h.div
							.class("flex justify-between text-sm")
							.children(
								h.span.attr("id", `${key}-label`).children(label),
								parts.value(h.output).children(show(value)),
							),
						parts.control(h.div.class("map-slider-control")).children(
							parts
								.track(h.div.class("map-slider-track"))
								.children(parts.indicator(h.div.class("map-slider-indicator"))),
							parts.thumb({
								element: h.div.class("map-slider-thumb"),
								input: h.input.attr("aria-labelledby", `${key}-label`),
							}),
						),
					),
			})

		return Dialog(h, {
			props: { open: model.open },
			onEmit: {
				RequestedOpen: () => SettingsMessage.RequestedOpen(),
				RequestedClose: () => SettingsMessage.RequestedClose(),
				Settled: () => undefined,
			},
			view: dialog =>
				h.div.children(
					dialog
						.trigger(h.button.class("map-control"))
						.attr("aria-label", "Map settings")
						.children("⚙"),
					dialog.portal(h.div)?.children(
						dialog.backdrop(h.div.class("fixed inset-0 z-40 bg-black/40")),
						dialog
							.popup(h.div)
							.class(
								"fixed top-1/2 left-1/2 z-50 flex w-96 max-w-[calc(100vw-2rem)] -translate-1/2 flex-col gap-4 rounded-md bg-background p-5 shadow-lg ring-2 ring-border",
							)
							.children(
								h.div
									.class("flex items-center justify-between")
									.children(
										dialog.title(h.h2).class("text-lg font-extrabold").children("Map settings"),
										dialog
											.close(h.button.class("map-control"))
											.attr("aria-label", "Close")
											.children("×"),
									),
								dialog
									.description(h.p)
									.class("text-sm text-muted-foreground")
									.children("Changes apply right away and are saved in this browser."),
								slider(
									"icon-size",
									"Icon size",
									settings.iconSize,
									{ min: 16, max: 64, step: 4 },
									value => `${value} px`,
									iconSize => ({ iconSize }),
								),
								slider(
									"opacity",
									"Icon opacity",
									Math.round(settings.opacity * 100),
									{ min: 20, max: 100, step: 5 },
									value => `${value}%`,
									percent => ({ opacity: percent / 100 }),
								),
								h.ul.class("flex flex-col gap-1").children(...Arr.map(TOGGLES, toggle)),
								h.button
									.class("map-sidebar-button self-start")
									.on("click", SettingsMessage.ClickedReset())
									.children("Reset to defaults"),
							),
					) ?? null,
				),
		})
	},
})
