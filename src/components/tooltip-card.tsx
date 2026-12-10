import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { ReactNode } from "react"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { Fragment } from "react"
import { Dot } from "@/components/guide-eyebrow"
import IconImage from "@/components/icon-image"

/*
 * The parts every guide tooltip is built from. A tooltip is a plain card: color lives in its
 * eyebrow and the glow or strip behind its image, never in a filled surface.
 *
 * - Image first (`TooltipBanner` + `TooltipHeading`): items you recognize by their art, such as
 *   gobblegums, elixirs, cards, augments, zombies and weapon builds.
 * - Header strip (`TooltipStrip`): perks, ammo mods and field upgrades, whose augments are the
 *   bulk of the card, so the image stays small and the augments open their own tooltips.
 */

export interface EyebrowItem {
	readonly label: string
	/** The item's tone, e.g. its rarity's text color. */
	readonly className?: string | undefined
}

/** The line above a tooltip's title: its rarity, type or kind, each in its own tone. */
export function TooltipEyebrow({
	items,
	className,
}: {
	items: ReadonlyArray<EyebrowItem>
	className?: string | undefined
}) {
	return (
		<div
			className={cn(
				"flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-4 font-semibold tracking-[0.08em] uppercase",
				className,
			)}
		>
			{Arr.map(items, (item, index) => (
				<Fragment key={item.label}>
					{index > 0 && <Dot caps />}
					<span className={item.className}>{item.label}</span>
				</Fragment>
			))}
		</div>
	)
}

/** The card itself. Its last block gets the bottom padding, unless it ends in a footer. */
export function TooltipCard({ children }: { children: ReactNode }) {
	return <div className="flex flex-col pb-4 has-[>[data-slot=tooltip-footer]]:pb-0">{children}</div>
}

type BannerFit = "icon" | "wide" | "portrait" | "portrait-center"

/**
 * The image across the top of the card, on a muted panel with a glow in the item's tone.
 * `icon` centers square art, `wide` fits a weapon, and `portrait` crops character art from the top
 * (`portrait-center` from the middle, for art whose subject sits there).
 */
export function TooltipBanner({
	image,
	alt,
	glow,
	fit = "icon",
}: {
	image: ImagePaths
	alt: string
	/** A `from-*` color for the glow, e.g. `from-tier-rare/25`. */
	glow: string
	fit?: BannerFit
}) {
	return (
		<div
			className={cn(
				"relative grid shrink-0 place-items-center overflow-hidden bg-muted/40",
				// Shorter on short screens, such as a phone held sideways, so the card fits.
				fit === "portrait" || fit === "portrait-center"
					? "h-36"
					: "h-28 [@media(max-height:30rem)]:h-20",
			)}
		>
			<div
				aria-hidden
				className={cn("absolute inset-0 bg-radial-[at_50%_60%] to-transparent to-70%", glow)}
			/>
			<IconImage
				featuredImage={image}
				alt={alt}
				width={fit === "icon" ? 80 : 320}
				height={fit === "icon" ? 80 : 144}
				sizes={fit === "icon" ? "80px" : "320px"}
				className={cn({
					"relative size-20 object-contain [@media(max-height:30rem)]:size-14": fit === "icon",
					"relative max-h-20 w-auto max-w-[85%] object-contain [@media(max-height:30rem)]:max-h-14":
						fit === "wide",
					// Pinned to the banner's box: in the grid, the image would grow to its own height and
					// be clipped from the top, whatever its object position.
					"absolute inset-0 size-full object-cover object-top": fit === "portrait",
					"absolute inset-0 size-full object-cover object-center": fit === "portrait-center",
				})}
			/>
		</div>
	)
}

/** The eyebrow and title under a banner. */
export function TooltipHeading({ eyebrow, title }: { eyebrow?: ReactNode; title: string }) {
	return (
		<div className="flex flex-col gap-1 px-4 pt-3">
			{eyebrow}
			<h3 className="text-lg leading-tight font-semibold text-balance">{title}</h3>
		</div>
	)
}

/** The header of a strip card: a small image beside the title and eyebrow, on a tinted band. */
export function TooltipStrip({
	image,
	alt,
	title,
	eyebrow,
	tone,
}: {
	image: ImagePaths
	alt: string
	title: string
	eyebrow: ReactNode
	/** Background and border classes for the band, e.g. `bg-brand/10 border-brand/25`. */
	tone: string
}) {
	return (
		<div className={cn("flex items-center gap-3 border-b px-4 py-3", tone)}>
			<IconImage
				featuredImage={image}
				alt={alt}
				width={40}
				height={40}
				sizes="80px"
				className="size-10 shrink-0 object-contain"
			/>
			<div className="flex min-w-0 flex-col gap-0.5">
				<h3 className="text-base leading-tight font-semibold text-balance">{title}</h3>
				{eyebrow}
			</div>
		</div>
	)
}

/** The item's description. */
export function TooltipText({ children }: { children: ReactNode }) {
	return <p className="px-4 pt-3 text-[13px] leading-5 text-foreground/80">{children}</p>
}

/** A titled block below a rule, such as a list of augments or attachments. */
export function TooltipSection({
	label,
	labelClassName,
	children,
}: {
	label: string
	/** The label's tone; muted when left out. */
	labelClassName?: string | undefined
	children: ReactNode
}) {
	return (
		<section className="mt-3 border-t border-border/60 px-4 pt-3">
			<h4
				className={cn(
					"mb-2 text-[11px] font-semibold tracking-[0.08em] uppercase",
					labelClassName ?? "text-muted-foreground",
				)}
			>
				{label}
			</h4>
			{children}
		</section>
	)
}

/** Label and value rows, e.g. a zombie's weak points. */
export function TooltipFacts({
	facts,
}: {
	facts: ReadonlyArray<{ readonly label: string; readonly value: ReactNode }>
}) {
	return (
		<dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1.5 px-4 pt-3 text-[13px]">
			{Arr.map(facts, fact => (
				<Fragment key={fact.label}>
					<dt className="text-muted-foreground">{fact.label}</dt>
					<dd className="font-medium">{fact.value}</dd>
				</Fragment>
			))}
		</dl>
	)
}

/** A link row at the bottom of the card, e.g. to the full bestiary entry. */
export function TooltipFooter({ children }: { children: ReactNode }) {
	return (
		<div
			data-slot="tooltip-footer"
			className="mt-4 flex items-center justify-end border-t border-border/60 px-4 py-2.5"
		>
			{children}
		</div>
	)
}
