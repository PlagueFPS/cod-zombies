import type { TSettingPath } from "@/map-state/settings"
import { useHotkey, type RegisterableHotkey } from "@tanstack/react-hotkeys"
import { CornerUpLeft, MapIcon, MapPin, MessageSquare, SettingsIcon } from "lucide-react"
import { useReducer, useState } from "react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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

export default function MapSettingsPanel() {
	const { defaultSettings, settings, updateSettings } = useMapSettings()
	const [panel, dispatch] = useReducer(updateSettingsDraft, settings, initSettingsDraft)
	const { open, draft: newSettings } = panel
	const isMobile = useIsMobile(1280)
	const [activeTab, setActiveTab] = useState("markers")
	const settingsShortcut: RegisterableHotkey = { key: "/", shift: true }

	const handleOpenChange = (open: boolean, save = false) => {
		if (!save) {
			dispatch(SettingsDraftMessage.OpenChanged({ open, saved: settings }))

			return
		}

		updateSettings(newSettings)
		dispatch(SettingsDraftMessage.Saved())
	}

	useHotkey(settingsShortcut, () => handleOpenChange(!open))

	const hasSettingChanged = (settingPath: TSettingPath) =>
		isSettingChanged(newSettings, defaultSettings, settingPath)

	const resetSetting = (settingPath: TSettingPath) => {
		dispatch(SettingsDraftMessage.SettingReset({ path: settingPath, defaults: defaultSettings }))
	}

	return (
		<Dialog open={open} onOpenChange={open => handleOpenChange(open)}>
			<Tooltip>
				<TooltipTrigger
					render={<Button variant="outline" size="icon-lg" />}
					aria-label="Map Settings. Keyboard Shortcut: ?"
					onClick={() => dispatch(SettingsDraftMessage.Opened())}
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
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Interactive Map Settings</DialogTitle>
					<DialogDescription>
						Customize your interactive map appearance and behavior.
					</DialogDescription>
				</DialogHeader>
				<Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
					<TabsList className="grid w-full grid-cols-3 bg-input/30">
						<TabsTrigger value="markers" className="group flex items-center gap-1.5">
							<MapPin className="size-4 group-data-[state=active]:text-primary" />
							<span>Markers</span>
						</TabsTrigger>
						<TabsTrigger value="popups" className="group flex items-center gap-1.5">
							<MessageSquare className="size-4 group-data-[state=active]:text-primary" />
							<span>Popups</span>
						</TabsTrigger>
						<TabsTrigger value="general" className="group flex items-center gap-1.5">
							<MapIcon className="size-4 group-data-[state=active]:text-primary" />
							<span>General</span>
						</TabsTrigger>
					</TabsList>

					<TabsContent value="markers" className="mt-4 space-y-4">
						<div className="space-y-2">
							<div className="flex items-center justify-between">
								<SettingLabel
									htmlFor="icon-size"
									label="Icon Size"
									changed={hasSettingChanged("markers.iconSize")}
									onReset={() => resetSetting("markers.iconSize")}
								/>
								<span className="text-sm text-muted-foreground">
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
									dispatch(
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
								<span className="text-sm text-muted-foreground">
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
									dispatch(
										SettingsDraftMessage.MarkersChanged({
											markers: { opacity: sliderNumber(value, newSettings.markers.opacity) },
										}),
									)
								}
								className="w-full"
							/>
						</div>
					</TabsContent>

					<TabsContent value="popups" className="mt-4 space-y-4">
						<div className="flex items-center justify-between">
							<div className="flex flex-col justify-center">
								<SettingLabel
									htmlFor="disable-gradients"
									label="Disable Gradients"
									changed={hasSettingChanged("popups.disableGradients")}
									onReset={() => resetSetting("popups.disableGradients")}
								/>
								<p className="text-sm text-muted-foreground">
									Hide the colored glow behind each popup's image.
								</p>
							</div>
							<Switch
								id="disable-gradients"
								checked={newSettings.popups.disableGradients}
								onCheckedChange={value =>
									dispatch(
										SettingsDraftMessage.PopupsChanged({ popups: { disableGradients: value } }),
									)
								}
								className="cursor-pointer"
							/>
						</div>
						<div className="flex items-center justify-between">
							<div className="flex flex-col justify-center">
								<SettingLabel
									htmlFor="disable-animations"
									label="Disable Animations"
									changed={hasSettingChanged("popups.disableAnimations")}
									onReset={() => resetSetting("popups.disableAnimations")}
								/>
								<p className="text-sm text-muted-foreground">
									Turn off popup entrance and exit animations.
								</p>
							</div>
							<Switch
								id="disable-animations"
								checked={newSettings.popups.disableAnimations}
								onCheckedChange={value =>
									dispatch(
										SettingsDraftMessage.PopupsChanged({ popups: { disableAnimations: value } }),
									)
								}
								className="cursor-pointer"
							/>
						</div>
					</TabsContent>

					<TabsContent value="general" className="mt-4 space-y-4">
						<div className="flex items-center justify-between">
							<div className="flex flex-col justify-center">
								<SettingLabel
									htmlFor="disable-zoom-animation"
									label="Disable Zoom Animation"
									changed={hasSettingChanged("general.disableZoomAnimation")}
									onReset={() => resetSetting("general.disableZoomAnimation")}
								/>
								<p className="text-sm text-muted-foreground">
									Turn off zoom animation when zooming in or out on the map.
								</p>
							</div>
							<Switch
								id="disable-zoom-animation"
								checked={newSettings.general.disableZoomAnimation}
								onCheckedChange={value =>
									dispatch(
										SettingsDraftMessage.GeneralChanged({
											general: { disableZoomAnimation: value },
										}),
									)
								}
								className="ml-1 cursor-pointer"
							/>
						</div>
						<div className="flex items-center justify-between">
							<div className="flex flex-col justify-center">
								<SettingLabel
									htmlFor="disable-fly-to-animation"
									label="Disable Flying Animation"
									changed={hasSettingChanged("general.disableFlyToAnimation")}
									onReset={() => resetSetting("general.disableFlyToAnimation")}
								/>
								<p className="text-sm text-muted-foreground">
									Turn off flying animation when clicking on a marker on the map.
								</p>
							</div>
							<Switch
								id="disable-fly-to-animation"
								checked={newSettings.general.disableFlyToAnimation}
								onCheckedChange={value =>
									dispatch(
										SettingsDraftMessage.GeneralChanged({
											general: { disableFlyToAnimation: value },
										}),
									)
								}
								className="cursor-pointer"
							/>
						</div>
					</TabsContent>
				</Tabs>
				<Separator />
				<div className="space-y-2">
					<h3 className="text-sm font-medium">Preview</h3>
					<div className="rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/50 p-4">
						<div className="flex items-center gap-3">
							<div
								className="flex items-center justify-center rounded-full bg-primary text-primary-foreground"
								style={{
									width: `${newSettings.markers.iconSize}px`,
									height: `${newSettings.markers.iconSize}px`,
									opacity: newSettings.markers.opacity,
								}}
							>
								<MapPin
									style={{
										width: `${newSettings.markers.iconSize * 0.6}px`,
										height: `${newSettings.markers.iconSize * 0.6}px`,
									}}
								/>
							</div>
							<div className="relative overflow-hidden rounded-md bg-popover px-4 py-2 text-center ring-1 ring-foreground/10">
								{!newSettings.popups.disableGradients && (
									<div
										aria-hidden
										className="absolute inset-0 bg-radial-[at_50%_60%] from-marker-objectives/25 to-transparent to-70%"
									/>
								)}
								<span className="relative text-xs">Popup Preview</span>
							</div>
						</div>
					</div>
				</div>
				<DialogFooter className="flex-row justify-between">
					{!isMobile ? (
						<div className="mr-auto flex items-center justify-center gap-1 text-sm text-muted-foreground">
							<span>Keyboard Shortcut:</span>
							<Shortcut shortcut={settingsShortcut} size="sm" />
						</div>
					) : null}
					<Button variant={"destructive"} onClick={() => handleOpenChange(false)}>
						Cancel
					</Button>
					<Button
						onClick={() => handleOpenChange(false, true)}
						className="bg-success/15 text-success-foreground hover:bg-success/25"
					>
						Save
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}
