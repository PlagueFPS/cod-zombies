import { Option } from "effect"
import { describe, expect, test } from "vite-plus/test"
import {
	DEFAULT_MAP_SETTINGS,
	migrateSettings,
	settingValue,
	type TMapSettings,
	type TSettingPath,
} from "@/map-state/settings"
import {
	initSettingsDraft,
	isSettingChanged,
	SettingsDraftMessage,
	sliderNumber,
	updateSettingsDraft,
} from "@/map-state/settings-draft"

const custom: TMapSettings = {
	_version: 1,
	markers: { iconSize: 48, opacity: 0.5 },
	popups: { disableGradients: true, disableAnimations: true },
	general: { disableZoomAnimation: true, disableFlyToAnimation: true },
}

const paths: readonly TSettingPath[] = [
	"markers.iconSize",
	"markers.opacity",
	"popups.disableGradients",
	"popups.disableAnimations",
	"general.disableZoomAnimation",
	"general.disableFlyToAnimation",
]

describe("migrateSettings", () => {
	test("upgrades only the version of older settings", () => {
		expect(migrateSettings({ ...custom, _version: 0 })).toEqual(Option.some(custom))
		expect(migrateSettings(custom)).toEqual(Option.none())
	})
})

describe("updateSettingsDraft", () => {
	const model = { open: true, draft: custom }

	test("starts closed with the saved settings", () => {
		expect(initSettingsDraft(custom)).toEqual({ open: false, draft: custom })
	})

	test("keeps the draft when opened or saved and discards it otherwise", () => {
		expect(updateSettingsDraft({ ...model, open: false }, SettingsDraftMessage.Opened())).toEqual(
			model,
		)
		expect(updateSettingsDraft(model, SettingsDraftMessage.Saved())).toEqual({
			open: false,
			draft: custom,
		})
		expect(
			updateSettingsDraft(
				model,
				SettingsDraftMessage.OpenChanged({ open: false, saved: DEFAULT_MAP_SETTINGS }),
			),
		).toEqual({ open: false, draft: DEFAULT_MAP_SETTINGS })
	})

	test("edits one setting in its section", () => {
		const { draft: markers } = updateSettingsDraft(
			model,
			SettingsDraftMessage.MarkersChanged({ markers: { iconSize: 16 } }),
		)

		const { draft: popups } = updateSettingsDraft(
			model,
			SettingsDraftMessage.PopupsChanged({ popups: { disableGradients: false } }),
		)

		const { draft: general } = updateSettingsDraft(
			model,
			SettingsDraftMessage.GeneralChanged({ general: { disableFlyToAnimation: false } }),
		)

		expect(markers).toEqual({ ...custom, markers: { iconSize: 16, opacity: 0.5 } })
		expect(popups).toEqual({
			...custom,
			popups: { disableGradients: false, disableAnimations: true },
		})
		expect(general).toEqual({
			...custom,
			general: { disableZoomAnimation: true, disableFlyToAnimation: false },
		})
	})

	test.each(paths)("resets %s and nothing else", path => {
		const message = SettingsDraftMessage.SettingReset({ path, defaults: DEFAULT_MAP_SETTINGS })
		const reset = updateSettingsDraft(model, message)

		for (const other of paths) {
			expect(settingValue(reset.draft, other)).toBe(
				settingValue(other === path ? DEFAULT_MAP_SETTINGS : custom, other),
			)
			expect(isSettingChanged(reset.draft, DEFAULT_MAP_SETTINGS, other)).toBe(other !== path)
		}

		expect(updateSettingsDraft(reset, message)).toBe(reset)
	})
})

test("reads a slider value from a number or a list", () => {
	expect(sliderNumber(24, 32)).toBe(24)
	expect(sliderNumber([24], 32)).toBe(24)
	expect(sliderNumber([], 32)).toBe(32)
})
