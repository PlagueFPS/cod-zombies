import { Data, Predicate } from "effect"
import {
	settingValue,
	withResetSetting,
	type TMapSettings,
	type TSettingPath,
} from "@/map-state/settings"

export interface SettingsDraftModel {
	readonly open: boolean
	/** Edits that are not saved yet. */
	readonly draft: TMapSettings
}

export const initSettingsDraft = (saved: TMapSettings): SettingsDraftModel => ({
	open: false,
	draft: saved,
})

export type SettingsDraftMessage = Data.TaggedEnum<{
	/** Opens the panel and keeps the draft. */
	Opened: {}
	/** Opens or closes the panel and discards the draft. */
	OpenChanged: { readonly open: boolean; readonly saved: TMapSettings }
	/** Closes the panel and keeps the draft, which the caller stores. */
	Saved: {}
	MarkersChanged: { readonly markers: Partial<TMapSettings["markers"]> }
	PopupsChanged: { readonly popups: Partial<TMapSettings["popups"]> }
	GeneralChanged: { readonly general: Partial<TMapSettings["general"]> }
	SettingReset: { readonly path: TSettingPath; readonly defaults: TMapSettings }
}>

export const SettingsDraftMessage = Data.taggedEnum<SettingsDraftMessage>()

export const updateSettingsDraft = (
	model: SettingsDraftModel,
	message: SettingsDraftMessage,
): SettingsDraftModel =>
	SettingsDraftMessage.$match(message, {
		Opened: (): SettingsDraftModel => ({ ...model, open: true }),
		OpenChanged: ({ open, saved }) => ({ open, draft: saved }),
		Saved: () => ({ ...model, open: false }),
		MarkersChanged: ({ markers }) => ({
			...model,
			draft: { ...model.draft, markers: { ...model.draft.markers, ...markers } },
		}),
		PopupsChanged: ({ popups }) => ({
			...model,
			draft: { ...model.draft, popups: { ...model.draft.popups, ...popups } },
		}),
		GeneralChanged: ({ general }) => ({
			...model,
			draft: { ...model.draft, general: { ...model.draft.general, ...general } },
		}),
		SettingReset: ({ path, defaults }) =>
			isSettingChanged(model.draft, defaults, path)
				? { ...model, draft: withResetSetting(model.draft, defaults, path) }
				: model,
	})

export const isSettingChanged = (draft: TMapSettings, defaults: TMapSettings, path: TSettingPath) =>
	settingValue(draft, path) !== settingValue(defaults, path)

/** A single-thumb slider reports a number or a one-item list. */
export function sliderNumber(value: number | readonly number[], fallback: number): number {
	if (Predicate.isNumber(value)) return value

	const [first] = value

	return Predicate.isNumber(first) ? first : fallback
}
