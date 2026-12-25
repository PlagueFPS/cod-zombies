import { it } from "@effect/vitest"
import { Arbitrary, Option, Schema } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { DEFAULT_SETTINGS, MapSettings, previewOf, StoredMapSettings } from "@/map/settings"

const read = Schema.decodeUnknownOption(StoredMapSettings)

const write = Schema.encodeOption(StoredMapSettings)

/** As readers saved it before the newer settings existed. */
const earlier = {
	_version: 1,
	markers: { iconSize: 48, opacity: 0.5 },
	popups: { disableAnimations: true },
	general: { disableZoomAnimation: true, disableFlyToAnimation: false },
}

describe("stored map settings", () => {
	test("keeps what a reader saved, and fills in the newer settings", () => {
		expect(read(earlier)).toEqual(
			Option.some({
				iconSize: 48,
				opacity: 0.5,
				groupMarkers: false,
				disableZoomAnimation: true,
				disableFlyToAnimation: false,
				disablePopupAnimation: true,
				panButtons: false,
			}),
		)
	})

	test("reads settings that still hold one that was removed", () => {
		const popups = { disableGradients: false, disableAnimations: true }

		expect(read({ ...earlier, popups })).toEqual(read(earlier))
	})

	test.each([null, [], { _version: 1 }, { ...earlier, markers: { iconSize: "large" } }])(
		"rejects %j, so the defaults apply",
		stored => {
			expect(read(stored)).toEqual(Option.none())
		},
	)

	it.prop("reads back what it writes", [Arbitrary.schema(MapSettings)], ([settings]) => {
		expect(Option.flatMap(write(settings), read)).toEqual(Option.some(settings))
	})
})

test("previews only how the markers look", () => {
	const draft: MapSettings = {
		iconSize: 64,
		opacity: 0.2,
		groupMarkers: true,
		disableZoomAnimation: true,
		disableFlyToAnimation: true,
		disablePopupAnimation: true,
		panButtons: true,
	}

	expect(previewOf(DEFAULT_SETTINGS, draft)).toEqual({
		...DEFAULT_SETTINGS,
		iconSize: 64,
		opacity: 0.2,
		groupMarkers: true,
	})
})
