import type { RegistryKeyInput } from "@/data/registry-helpers"
import { cn } from "cn"
import { Option, Array as Arr } from "effect"
import { Copy } from "lucide-react"
import { CopyStatusIcon, useCopyStatus } from "@/components/copy-feedback"
import { GuideTooltip } from "@/components/guide-tooltip"
import {
	TooltipBanner,
	TooltipCard,
	TooltipEyebrow,
	TooltipHeading,
	TooltipSection,
	TooltipText,
} from "@/components/tooltip-card"
import { Button } from "@/components/ui/button"
import { getWeaponBuildByKey, type WeaponBuild, type WeaponBuildKey } from "@/data/weapon-builds"

export default function WeaponBuildTooltip({
	weaponBuildKey,
}: {
	weaponBuildKey: RegistryKeyInput<WeaponBuildKey>
}) {
	const weaponBuild = getWeaponBuildByKey(weaponBuildKey)

	if (Option.isNone(weaponBuild)) {
		console.error(`Unable to render tooltip for weapon build: ${weaponBuildKey}`)

		return "[MISSING_WEAPON_BUILD]"
	}

	return (
		<GuideTooltip
			label={weaponBuild.value.title}
			variant="inlineTight"
			trigger={
				<span className="text-center text-brand-foreground underline decoration-brand decoration-dotted underline-offset-4 group-hover:no-underline">
					{weaponBuild.value.title}
				</span>
			}
		>
			<WeaponBuildTooltipContent weaponBuild={weaponBuild.value} />
		</GuideTooltip>
	)
}

const WeaponBuildTooltipContent = ({ weaponBuild }: { weaponBuild: WeaponBuild }) => {
	// The button is its own feedback, like Copy URL: the icon swaps to show the result instead of a toast.
	const { status, copy, announcement } = useCopyStatus({
		copied: "Build code copied",
		failed: "Couldn't copy the build code",
	})

	return (
		<TooltipCard>
			<TooltipBanner
				image={weaponBuild.image}
				alt={weaponBuild.title}
				glow="from-brand/25"
				fit="wide"
			/>
			<TooltipHeading
				title={weaponBuild.title}
				eyebrow={
					<TooltipEyebrow
						items={[{ label: "Weapon build", className: "text-brand-700 dark:text-brand-500" }]}
					/>
				}
			/>
			{Option.match(weaponBuild.buildCode, {
				onNone: () => null,
				onSome: buildCode => (
					<div className="mx-4 mt-3 flex items-center gap-2 rounded-lg bg-muted/50 py-1.5 pr-1.5 pl-3 ring-1 ring-foreground/5">
						<code className="min-w-0 flex-1 truncate font-mono text-xs font-semibold text-foreground">
							{buildCode}
						</code>
						<Button
							variant="ghost"
							size="sm"
							onClick={() => copy(buildCode)}
							aria-label="Copy build code"
							className={cn(
								// The hit area grows to 44px on touch without changing the button's size.
								"relative h-7 w-7 rounded-md p-0 text-muted-foreground hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2",
								{
									"text-success hover:text-success": status === "copied",
									"text-destructive hover:text-destructive": status === "failed",
								},
							)}
						>
							<CopyStatusIcon status={status} icon={Copy} className="size-3.5" />
						</Button>
						<span role="status" className="sr-only">
							{announcement}
						</span>
					</div>
				),
			})}
			{Option.match(weaponBuild.attachments, {
				onNone: () => null,
				onSome: attachments => (
					<TooltipSection label="Attachments">
						<ul className="flex flex-col gap-1.5">
							{Arr.map(attachments, attachment => (
								<li key={attachment.id} className="flex items-baseline justify-between gap-4">
									<span className="text-[13px] font-medium">{attachment.title}</span>
									<span className="shrink-0 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
										{attachment.type}
									</span>
								</li>
							))}
						</ul>
					</TooltipSection>
				),
			})}
			{Option.isNone(weaponBuild.attachments) && Option.isNone(weaponBuild.buildCode) && (
				<TooltipText>Stock configuration</TooltipText>
			)}
		</TooltipCard>
	)
}
