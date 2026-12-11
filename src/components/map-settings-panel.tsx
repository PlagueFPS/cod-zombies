import type { TSettingPath } from "@/map-state/settings"
import { useHotkey, type RegisterableHotkey } from "@tanstack/react-hotkeys"
import { Option } from "effect"
import { CornerUpLeft, SettingsIcon } from "lucide-react"
import { type ReactNode, useReducer } from "react"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useMapSettings } from "@/contexts/interactive-map-settings"
import { useIsMobile } from "@/hooks/use-mobile"
import {
	initSettingsDraft,
	isSettingChanged,
	SettingsDraftMessage,
	sliderNumber,
	updateSettingsDraft,
} from "@/map-state/settings-draft"

function SettingLabel({
	htmlFor,
	label,
	changed,
	onReset,
}: {
	htmlFor: string
	label: string
	changed: boolean
	onReset: () => void
}) {
	return (
		<div className="relative flex items-center gap-2">
			<Label
				id={`${htmlFor}-label`}
				htmlFor={htmlFor}
				className="text-base after:absolute after:inset-0"
			>
				{label}
			</Label>
			{changed && (
				<Tooltip>
					<TooltipTrigger
						aria-label={`Reset ${label} to Default`}
						className="relative cursor-pointer text-foreground/60 transition-colors hover:text-foreground"
						onClick={onReset}
					>
						<CornerUpLeft className="size-4" />
					</TooltipTrigger>
					<TooltipContent className="z-999" side="right" sideOffset={4}>
						Reset to Default
					</TooltipContent>
				</Tooltip>
			)}
		</div>
	)
}

/** A group of settings under a small heading. */
function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="space-y-4">
			<h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
			{children}
		</section>
	)
}

function SettingSwitch({
	id,
	label,
	description,
	checked,
	changed,
	onReset,
	onCheckedChange,
}: {
	id: string
	label: string
	description: string
	checked: boolean
	changed: boolean
	onReset: () => void
	onCheckedChange: (checked: boolean) => void
}) {
	return (
		<div className="flex items-center justify-between gap-4">
			<div className="flex flex-col justify-center">
				<SettingLabel htmlFor={id} label={label} changed={changed} onReset={onReset} />
				<p className="text-sm text-muted-foreground">{description}</p>
			</div>
			<Switch
				id={id}
				checked={checked}
				onCheckedChange={onCheckedChange}
				className="shrink-0 cursor-pointer"
			/>
		</div>
	)
}

export default function MapSettingsPanel() {
	const { defaultSettings, savedSettings, setPreview, updateSettings } = useMapSettings()
	const [panel, dispatch] = useReducer(updateSettingsDraft, savedSettings, initSettingsDraft)
	const { open, draft: newSettings } = panel
	const isMobile = useIsMobile(1280)
	const settingsShortcut: RegisterableHotkey = { key: "/", shift: true }

	/*
	 * While the panel is open, the map shows the draft's marker size and opacity, so they're judged
	 * where they apply. The animation settings wait for Save: changing them rebuilds the map, which
	 * would close the panel and reset the view.
	 */
	const send = (message: SettingsDraftMessage) => {
		const next = updateSettingsDraft(panel, message)
		dispatch(message)
		setPreview(
			next.open ? Option.some({ ...savedSettings, markers: next.draft.markers }) : Option.none(),
		)
	}

	const handleOpenChange = (open: boolean, save = false) => {
		if (!save) {
			send(SettingsDraftMessage.OpenChanged({ open, saved: savedSettings }))

			return
		}

		updateSettings(newSettings)
		send(SettingsDraftMessage.Saved())
	}

	useHotkey(settingsShortcut, () => handleOpenChange(!open))

	const hasSettingChanged = (settingPath: TSettingPath) =>
		isSettingChanged(newSettings, defaultSettings, settingPath)

	const resetSetting = (settingPath: TSettingPath) => {
		send(SettingsDraftMessage.SettingReset({ path: settingPath, defaults: defaultSettings }))
	}

	return (
		<Dialog open={open} onOpenChange={open => handleOpenChange(open)}>
			<Tooltip>
				<TooltipTrigger
					render={<Button variant="outline" size="icon-lg" />}
					aria-label="Map Settings. Keyboard Shortcut: ?"
					onClick={() => send(SettingsDraftMessage.Opened())}
					className="w-full sm:p-2"
				>
					<SettingsIcon className="size-4" />
				</TooltipTrigger>
				<TooltipContent
					side="left"
					sideOffset={5}
					className="z-999 flex items-center justify-center gap-2"
				>
					<Shortcut shortcut={settingsShortcut} size="sm" variant="ghost" />
					<span>Map Settings</span>
				</TooltipContent>
			</Tooltip>
			{/* No blur behind it, so the markers it previews stay clear. */}
			<DialogContent overlayClassName="supports-backdrop-filter:backdrop-blur-none">
				<DialogHeader>
					<DialogTitle>Interactive Map Settings</DialogTitle>
					<DialogDescription>
						Marker changes show on the map as you make them. Animation changes apply on save.
					</DialogDescription>
				</DialogHeader>
				<SettingsSection title="Markers">
					<div className="space-y-2">
						<div className="flex items-center justify-between">
							<SettingLabel
								htmlFor="icon-size"
								label="Icon Size"
								changed={hasSettingChanged("markers.iconSize")}
								onReset={() => resetSetting("markers.iconSize")}
							/>
							<span className="text-sm text-muted-foreground tabular-nums">
								{newSettings.markers.iconSize}px
							</span>
						</div>
						<Slider
							id="icon-size"
							aria-labelledby="icon-size-label"
							min={16}
							max={64}
							step={4}
							value={[newSettings.markers.iconSize]}
							onValueChange={value =>
								send(
									SettingsDraftMessage.MarkersChanged({
										markers: { iconSize: sliderNumber(value, newSettings.markers.iconSize) },
									}),
								)
							}
							className="h-1 w-full"
						/>
					</div>
					<div className="space-y-2">
						<div className="flex items-center justify-between">
							<SettingLabel
								htmlFor="icon-opacity"
								label="Opacity"
								changed={hasSettingChanged("markers.opacity")}
								onReset={() => resetSetting("markers.opacity")}
							/>
							<span className="text-sm text-muted-foreground tabular-nums">
								{Math.floor(newSettings.markers.opacity * 100)}%
							</span>
						</div>
						<Slider
							id="icon-opacity"
							aria-labelledby="icon-opacity-label"
							min={0}
							max={1}
							step={0.05}
							value={[newSettings.markers.opacity]}
							onValueChange={value =>
								send(
									SettingsDraftMessage.MarkersChanged({
										markers: { opacity: sliderNumber(value, newSettings.markers.opacity) },
									}),
								)
							}
							className="w-full"
						/>
					</div>
				</SettingsSection>
				<Separator />
				<SettingsSection title="Animations">
					<SettingSwitch
						id="disable-zoom-animation"
						label="Disable Zoom Animation"
						description="When zooming in or out."
						checked={newSettings.general.disableZoomAnimation}
						changed={hasSettingChanged("general.disableZoomAnimation")}
						onReset={() => resetSetting("general.disableZoomAnimation")}
						onCheckedChange={value =>
							send(
								SettingsDraftMessage.GeneralChanged({ general: { disableZoomAnimation: value } }),
							)
						}
					/>
					<SettingSwitch
						id="disable-fly-to-animation"
						label="Disable Flying Animation"
						description="When the map moves to a marker you click."
						checked={newSettings.general.disableFlyToAnimation}
						changed={hasSettingChanged("general.disableFlyToAnimation")}
						onReset={() => resetSetting("general.disableFlyToAnimation")}
						onCheckedChange={value =>
							send(
								SettingsDraftMessage.GeneralChanged({ general: { disableFlyToAnimation: value } }),
							)
						}
					/>
					<SettingSwitch
						id="disable-popup-animation"
						label="Disable Popup Animation"
						description="When a marker's popup opens or closes."
						checked={newSettings.popups.disableAnimations}
						changed={hasSettingChanged("popups.disableAnimations")}
						onReset={() => resetSetting("popups.disableAnimations")}
						onCheckedChange={value =>
							send(SettingsDraftMessage.PopupsChanged({ popups: { disableAnimations: value } }))
						}
					/>
				</SettingsSection>
				<DialogFooter className="flex-row justify-between">
					{!isMobile ? (
						<div className="mr-auto flex items-center justify-center gap-1 text-sm text-muted-foreground">
							<span>Keyboard Shortcut:</span>
							<Shortcut shortcut={settingsShortcut} size="sm" />
						</div>
					) : null}
					<Button variant="destructive" onClick={() => handleOpenChange(false)}>
						Cancel
					</Button>
					<Button onClick={() => handleOpenChange(false, true)}>Save</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
