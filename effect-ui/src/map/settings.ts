import { Effect, Schema } from "effect"
import { KeyValueStore } from "effect/persistence"
import { Atom } from "effect/reactivity"
import { UiAtom } from "effect/ui"

export const DEFAULT_SETTINGS = {
	iconSize: 32,
	opacity: 1,
	groupMarkers: false,
	popupColors: true,
	animatePopups: true,
	animateZoom: true,
	animateFlyTo: true,
	panButtons: false,
} as const satisfies Record<string, number | boolean>

/**
 * The reader's map settings. A missing field decodes to its default, so settings saved before a
 * field was added keep their values.
 */
export const MapSettings = Schema.Struct({
	/** The size of a marker icon in pixels. */
	iconSize: Schema.Int.check(Schema.isBetween({ minimum: 16, maximum: 64 })).pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.iconSize)),
	),
	/** From 0.2, faint, to 1, opaque. */
	opacity: Schema.Finite.check(Schema.isBetween({ minimum: 0.2, maximum: 1 })).pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.opacity)),
	),
	/** Whether markers close together show as one button with a count. */
	groupMarkers: Schema.Boolean.pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.groupMarkers)),
	),
	/** Whether a popup's background takes its marker category's color. */
	popupColors: Schema.Boolean.pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.popupColors)),
	),
	/** Whether popups fade in and out. */
	animatePopups: Schema.Boolean.pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.animatePopups)),
	),
	/** Whether the zoom buttons and keys animate. */
	animateZoom: Schema.Boolean.pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.animateZoom)),
	),
	/** Whether the map glides to a marker that opens. */
	animateFlyTo: Schema.Boolean.pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.animateFlyTo)),
	),
	/**
	 * Whether the pan buttons show, for a reader who can tap but can't drag (WCAG 2.5.7). They're
	 * off by default, because search, area names and the zoom buttons already reach every area and
	 * marker without dragging. The buttons add the spots in between.
	 */
	panButtons: Schema.Boolean.pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(DEFAULT_SETTINGS.panButtons)),
	),
})

export type MapSettings = typeof MapSettings.Type

// The server has no storage, so it renders the defaults. Node defines its own `localStorage`,
// which warns when read, so the check is for a browser window.
const storage = Atom.runtime(
	typeof window === "undefined"
		? KeyValueStore.layerMemory
		: KeyValueStore.layerStorage(() => localStorage),
)

const settingsAtom = Atom.kvs({
	runtime: storage,
	key: "map-settings",
	schema: Schema.toCodecJson(MapSettings),
	defaultValue: () => DEFAULT_SETTINGS,
}).pipe(Atom.keepAlive)

/** The settings, which components list in `reads` and write with `Settings.set`. */
export const Settings = UiAtom.share(settingsAtom, { name: "MapSettings", schema: MapSettings })
