import { Effect, Match, Option, Schema } from "effect"

const CURRENT_VERSION = 1

export const DEFAULT_MAP_SETTINGS = {
	/**Current version of the settings */
	_version: CURRENT_VERSION,
	markers: {
		/**
		 * The size of the icon for each marker in pixels.
		 * @default 32
		 */
		iconSize: 32,
		/**
		 * The opacity of the marker icons. 0 is fully transparent, 1 is fully opaque.
		 * @default 1
		 */
		opacity: 1,
	},
	popups: {
		/**
		 * Disable the gradient background of popups.
		 * @default false
		 */
		disableGradients: false,
		/**
		 * Disable the animation entrance and exit animation of popups.
		 * @default false
		 */
		disableAnimations: false,
	},
	general: {
		/**
		 * Disable the map/marker zoom animation.
		 * @default false
		 */
		disableZoomAnimation: false,
		/**
		 * Disable the flyTo animation when the user clicks on a new marker.
		 * @default false
		 */
		disableFlyToAnimation: false,
	},
}

export const MapSettingsSchema = Schema.Struct({
	_version: Schema.Int.pipe(
		Schema.withDecodingDefaultKey(Effect.succeed(CURRENT_VERSION), { encodingStrategy: "omit" }),
	),
	markers: Schema.Struct({ iconSize: Schema.Finite, opacity: Schema.Finite }),
	popups: Schema.Struct({ disableGradients: Schema.Boolean, disableAnimations: Schema.Boolean }),
	general: Schema.Struct({
		disableZoomAnimation: Schema.Boolean,
		disableFlyToAnimation: Schema.Boolean,
	}),
})

/** Type representing validated map settings. */
export type TMapSettings = typeof MapSettingsSchema.Type

/** Union type representing all nested setting paths */
export type TSettingPath = {
	[K in keyof TMapSettings]: TMapSettings[K] extends object
		? {
				[P in keyof TMapSettings[K]]: `${K & string}.${P & string}`
			}[keyof TMapSettings[K]]
		: never
}[keyof TMapSettings]

/** The upgrade for settings saved by an older version, or `None` when they are current. */
export const migrateSettings = (settings: TMapSettings): Option.Option<TMapSettings> =>
	settings._version < CURRENT_VERSION
		? Option.some({ ...settings, _version: CURRENT_VERSION })
		: Option.none()

export function settingValue(settings: TMapSettings, path: TSettingPath) {
	return Match.value(path).pipe(
		Match.when("markers.iconSize", () => settings.markers.iconSize),
		Match.when("markers.opacity", () => settings.markers.opacity),
		Match.when("popups.disableGradients", () => settings.popups.disableGradients),
		Match.when("popups.disableAnimations", () => settings.popups.disableAnimations),
		Match.when("general.disableZoomAnimation", () => settings.general.disableZoomAnimation),
		Match.when("general.disableFlyToAnimation", () => settings.general.disableFlyToAnimation),
		Match.exhaustive,
	)
}

export function withResetSetting(
	settings: TMapSettings,
	defaults: TMapSettings,
	path: TSettingPath,
): TMapSettings {
	return Match.value(path).pipe(
		Match.when("markers.iconSize", () => ({
			...settings,
			markers: { ...settings.markers, iconSize: defaults.markers.iconSize },
		})),
		Match.when("markers.opacity", () => ({
			...settings,
			markers: { ...settings.markers, opacity: defaults.markers.opacity },
		})),
		Match.when("popups.disableGradients", () => ({
			...settings,
			popups: { ...settings.popups, disableGradients: defaults.popups.disableGradients },
		})),
		Match.when("popups.disableAnimations", () => ({
			...settings,
			popups: { ...settings.popups, disableAnimations: defaults.popups.disableAnimations },
		})),
		Match.when("general.disableZoomAnimation", () => ({
			...settings,
			general: {
				...settings.general,
				disableZoomAnimation: defaults.general.disableZoomAnimation,
			},
		})),
		Match.when("general.disableFlyToAnimation", () => ({
			...settings,
			general: {
				...settings.general,
				disableFlyToAnimation: defaults.general.disableFlyToAnimation,
			},
		})),
		Match.exhaustive,
	)
}
