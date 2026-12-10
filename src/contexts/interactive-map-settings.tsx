import { Option, Predicate } from "effect"
import { createContext, useContext, useState } from "react"
import { useLocalStorage } from "@/hooks/use-local-storage"
import {
	DEFAULT_MAP_SETTINGS,
	MapSettingsSchema,
	migrateSettings,
	type TMapSettings,
} from "@/map-state/settings"

const STORAGE_KEY = "map-settings"

interface IMapSettingsContext {
	/** Default settings */
	defaultSettings: TMapSettings
	/** The settings the map shows: the preview while the settings panel is open, else the saved ones */
	settings: TMapSettings
	/** The stored settings, without the preview */
	savedSettings: TMapSettings
	/** Shows unsaved settings on the map, or `Option.none()` to go back to the saved ones */
	setPreview: (preview: Option.Option<TMapSettings>) => void
	/** Updates the current map settings */
	updateSettings: (newSettings: Partial<TMapSettings>) => void
	/** Resets the current map settings to default */
	resetSettings: () => void
}

const MapSettingsContext = createContext<IMapSettingsContext>({
	defaultSettings: DEFAULT_MAP_SETTINGS,
	settings: DEFAULT_MAP_SETTINGS,
	savedSettings: DEFAULT_MAP_SETTINGS,
	setPreview: () => {},
	updateSettings: () => {},
	resetSettings: () => {},
})

export function MapSettingsProvider({ children }: { children: React.ReactNode }) {
	const [settings, setSettings] = useLocalStorage(
		STORAGE_KEY,
		DEFAULT_MAP_SETTINGS,
		MapSettingsSchema,
	)

	const [preview, setPreview] = useState<Option.Option<TMapSettings>>(Option.none())

	const migrated = migrateSettings(settings)

	if (Option.isSome(migrated)) {
		setSettings(migrated.value)
	}

	const updateSettings = (newSettings: Partial<TMapSettings>) => {
		setSettings(current => ({
			...current,
			...newSettings,
		}))
	}

	const resetSettings = () => {
		setSettings(DEFAULT_MAP_SETTINGS)
	}

	return (
		<MapSettingsContext
			value={{
				defaultSettings: DEFAULT_MAP_SETTINGS,
				settings: Option.getOrElse(preview, () => settings),
				savedSettings: settings,
				setPreview,
				updateSettings,
				resetSettings,
			}}
		>
			{children}
		</MapSettingsContext>
	)
}

export const useMapSettings = () => {
	const context = useContext(MapSettingsContext)

	if (Predicate.isNullish(context)) {
		throw new Error("useMapSettings must be used within a MapSettingsProvider")
	}

	return context
}
