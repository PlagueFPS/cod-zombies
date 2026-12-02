import { Option, Predicate } from "effect"
import { createContext, useContext } from "react"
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
	/** Current map settings */
	settings: TMapSettings
	/** Updates the current map settings */
	updateSettings: (newSettings: Partial<TMapSettings>) => void
	/** Resets the current map settings to default */
	resetSettings: () => void
}

const MapSettingsContext = createContext<IMapSettingsContext>({
	defaultSettings: DEFAULT_MAP_SETTINGS,
	settings: DEFAULT_MAP_SETTINGS,
	updateSettings: () => {},
	resetSettings: () => {},
})

export function MapSettingsProvider({ children }: { children: React.ReactNode }) {
	const [settings, setSettings] = useLocalStorage(
		STORAGE_KEY,
		DEFAULT_MAP_SETTINGS,
		MapSettingsSchema,
	)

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
			value={{ defaultSettings: DEFAULT_MAP_SETTINGS, settings, updateSettings, resetSettings }}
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
