import { BrowserKeyValueStore } from "@effect/platform-browser"
import { Effect, Schema, SchemaTransformation } from "effect"
import { KeyValueStore } from "effect/persistence"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"

export const MapSettings = Schema.Struct({
	/** The size of a marker icon in pixels, 16 to 64. */
	iconSize: Schema.Finite,
	/** The opacity of the marker icons, from 0 to 1. */
	opacity: Schema.Finite,
	/** Whether markers that would overlap show as one button with a count. */
	groupMarkers: Schema.Boolean,
	disableZoomAnimation: Schema.Boolean,
	/** Whether the map jumps to a marker that opens instead of gliding there. */
	disableFlyToAnimation: Schema.Boolean,
	disablePopupAnimation: Schema.Boolean,
	/** Whether pan buttons show, for a reader who can tap but can't drag (WCAG 2.5.7). */
	panButtons: Schema.Boolean,
})

export type MapSettings = typeof MapSettings.Type

export const SettingsTab = Schema.Literals(["Markers", "Animations", "Controls"])

export type SettingsTab = typeof SettingsTab.Type

/** What the map shows while the panel is open: the marker settings change it before they're saved. */
export const previewOf = (
	saved: MapSettings,
	{ iconSize, opacity, groupMarkers }: MapSettings,
): MapSettings => ({ ...saved, iconSize, opacity, groupMarkers })

export const DEFAULT_SETTINGS: MapSettings = {
	iconSize: 32,
	opacity: 1,
	groupMarkers: false,
	disableZoomAnimation: false,
	disableFlyToAnimation: false,
	disablePopupAnimation: false,
	panButtons: false,
}

const withDefault = (value: boolean) =>
	Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(value)))

/** The shape readers' browsers already hold. A field added to it needs a default. */
export const StoredMapSettings = Schema.Struct({
	_version: Schema.Literal(1).pipe(Schema.withDecodingDefaultKey(Effect.succeed(1 as const))),
	markers: Schema.Struct({
		iconSize: Schema.Finite,
		opacity: Schema.Finite,
		group: withDefault(DEFAULT_SETTINGS.groupMarkers),
	}),
	popups: Schema.Struct({ disableAnimations: Schema.Boolean }),
	general: Schema.Struct({
		disableZoomAnimation: Schema.Boolean,
		disableFlyToAnimation: Schema.Boolean,
		panButtons: withDefault(DEFAULT_SETTINGS.panButtons),
	}),
}).pipe(
	Schema.decodeTo(
		MapSettings,
		SchemaTransformation.transform({
			decode: ({ markers, popups, general }) => ({
				iconSize: markers.iconSize,
				opacity: markers.opacity,
				groupMarkers: markers.group,
				disableZoomAnimation: general.disableZoomAnimation,
				disableFlyToAnimation: general.disableFlyToAnimation,
				disablePopupAnimation: popups.disableAnimations,
				panButtons: general.panButtons,
			}),
			encode: settings => ({
				_version: 1 as const,
				markers: {
					iconSize: settings.iconSize,
					opacity: settings.opacity,
					group: settings.groupMarkers,
				},
				popups: { disableAnimations: settings.disablePopupAnimation },
				general: {
					disableZoomAnimation: settings.disableZoomAnimation,
					disableFlyToAnimation: settings.disableFlyToAnimation,
					panButtons: settings.panButtons,
				},
			}),
		}),
	),
)

// Checks for a window because Node has its own `localStorage`, which warns when read.
const storage = Atom.runtime(
	typeof window === "undefined"
		? KeyValueStore.layerMemory
		: BrowserKeyValueStore.layerLocalStorage,
)

/** The reader's saved map settings, which components list in `reads` and write with `set`. */
export const SavedSettings = UiAtom.share(
	Atom.kvs({
		runtime: storage,
		key: "map-settings",
		schema: Schema.toCodecJson(StoredMapSettings),
		defaultValue: () => DEFAULT_SETTINGS,
	}).pipe(Atom.keepAlive),
	{ name: "MapSettings", schema: MapSettings },
)
