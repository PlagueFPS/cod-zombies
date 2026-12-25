import type { MapConfig } from "@/data/interactive-map"
import { it } from "@effect/vitest"
import { Array as Arr, Effect, Equal, Schema } from "effect"
import { Command, Component } from "effect/ui"
import { HtmlScene } from "effect/ui/html/testing"
import { Story } from "effect/ui/testing"
import { describe, expect, test } from "vite-plus/test"
import { DriveMap } from "@/map/drive-map"
import { DEFAULT_SETTINGS, MapSettings, SavedSettings } from "@/map/settings"
import { SidebarOpen } from "@/map/sidebar-state"
import { MapMessage, MapScreen, PreloadDrawer } from "@/map/ui/map-screen"
import { AppRoute } from "@/routes"

const config: MapConfig = {
	layers: [{ id: "main", title: "Main", tiles: "terminus/terminus-layer", markers: [] }],
}

const props = {
	title: "Terminus",
	route: AppRoute.Map({ params: { mapId: "terminus" } }),
	config,
}

const saved: MapSettings = { ...DEFAULT_SETTINGS, iconSize: 48 }

const draft: MapSettings = { ...DEFAULT_SETTINGS, iconSize: 64, disableZoomAnimation: true }

const wide = MapMessage.ChangedWidth({ wide: true })

const narrow = MapMessage.ChangedWidth({ wide: false })

const shortcut = MapMessage.PressedSidebarShortcut()

const start = (sidebarOpen: boolean) =>
	Story.start(MapScreen, props).shared(SavedSettings, saved).shared(SidebarOpen, sidebarOpen)

// `explore` finds a Command by its name, and a shared atom keeps the definition behind `set` private.
const writeOf = <S extends Schema.Codec<any, any>>(atom: string, value: S) =>
	Command.make(`${atom}.set`, { args: { value } }, () => Effect.succeed(Component.noop))

describe("the map screen", () => {
	test.each([true, false])("holds up in any order of events, sidebar open: %s", sidebarOpen => {
		// Writes queue without limit, so the search stops at a depth instead of closing.
		const { states } = Story.explore(MapScreen, props, {
			messages: [
				wide,
				narrow,
				MapMessage.ToggledSidebar({ open: true, instant: false }),
				MapMessage.ToggledSidebar({ open: false, instant: false }),
				shortcut,
				MapMessage.OpenedSettings(),
				MapMessage.ChangedDraft({ draft }),
				MapMessage.CanceledSettings(),
				MapMessage.SavedDraft(),
			],
			commands: [
				[PreloadDrawer, { success: [undefined] }],
				[writeOf("MapSidebarOpen", Schema.Boolean), { success: [Component.noop] }],
				[writeOf("MapSettings", MapSettings), { success: [Component.noop] }],
			],
			shared: [
				[SavedSettings, saved],
				[SidebarOpen, sidebarOpen],
			],
			// The drawer is a phone's only, and nothing opens that isn't drawn.
			invariant: ({ model }) =>
				(!model.drawer || (model.wide === false && model.drawerOpened)) &&
				(!model.settingsOpen || model.settingsOpened),
			transition: ({ before, after, message }) => {
				const is = (...tags: ReadonlyArray<typeof message._tag>) => Arr.contains(tags, message._tag)
				const draftBefore = is("OpenedSettings") ? saved : before.draft
				const canCloseSettings = is("CanceledSettings", "SavedDraft")
				const canCloseDrawer = is("ChangedWidth", "ToggledSidebar", "PressedSidebarShortcut")

				return (
					(is("ChangedDraft") || Equal.equals(after.draft, draftBefore)) &&
					(!before.settingsOpen || after.settingsOpen || canCloseSettings) &&
					(!before.drawer || after.drawer || canCloseDrawer)
				)
			},
			depth: 5,
		})

		expect(states).toBeGreaterThan(1000)
	})

	test("saves the draft on Save alone", () => {
		const edited = () =>
			start(true).send(MapMessage.OpenedSettings()).send(MapMessage.ChangedDraft({ draft }))

		edited().send(MapMessage.CanceledSettings()).expectNone()

		const story = edited().send(MapMessage.SavedDraft()).expectExact(SavedSettings.set(draft))
		expect(story.current.model.settingsOpen).toBe(false)
	})

	test.each([true, false])("remembers the sidebar beside the map, not a phone's: %s", open => {
		start(open).send(wide).send(shortcut).expectExact(SidebarOpen.set(!open))

		const phone = start(open).send(narrow).resolve(PreloadDrawer, undefined).send(shortcut)
		phone.expectNone()
		expect(phone.current.model.drawer).toBe(true)
		phone.send(shortcut).expectNone()
		expect(phone.current.model.drawer).toBe(false)
	})

	it.effect("animates zooms as saved, whatever the draft says", () =>
		Effect.gen(function* () {
			for (const disableZoomAnimation of [true, false]) {
				const scene = yield* HtmlScene.make(MapScreen, props)
				scene.shared(SavedSettings, { ...saved, disableZoomAnimation }).shared(SidebarOpen, true)

				const drive = (animateZoom: boolean) =>
					DriveMap({
						view: null,
						tiles: "terminus/terminus-layer",
						openPlace: null,
						reveal: null,
						animateZoom,
						animateFlyTo: true,
					})

				scene.expectMount(drive(!disableZoomAnimation))
				scene.given(model => ({
					...model,
					settingsOpen: true,
					draft: { ...saved, disableZoomAnimation: !disableZoomAnimation },
				}))
				scene.expectMount(drive(!disableZoomAnimation))
			}
		}),
	)
})
