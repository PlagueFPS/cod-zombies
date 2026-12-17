import type { Tip, TipKey, TipOf, TipTone } from "@/guides/guide"
import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { Drawn, Slot } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Array as Arr, Match } from "effect"
import { ArrowRight } from "lucide"
import { ArtBanner } from "@/components/art-banner"
import { Icon } from "@/components/icons/icon"
import { IconImage } from "@/components/icons/icon-image"
import { SpeedMeter, ZombieTypeMeter } from "@/components/meter"
import { TooltipEyebrow } from "@/components/tooltip-eyebrow"
import { BuildCode } from "@/guides/build-code"
import { AppRoute } from "@/routes"
import { classTable } from "@/utils/class-table"

/*
 * Color lives in a tip's eyebrow and behind its image, never in a filled surface. Items known by
 * their art get an `ArtBanner`. Perks, ammo mods and field upgrades get a `Strip`, as their augments
 * fill the card.
 */

const brandText = cn("text-brand-700 dark:text-brand-500")

/** `name` colors the item's name in a sentence, `label` the line above its title, `glow` its art. */
const toneClasses = classTable({
	item: {
		name: "text-tooltip-foreground decoration-tooltip-foreground",
		label: brandText,
		glow: "from-brand/25",
	},
	brand: {
		name: "text-brand-foreground decoration-brand",
		label: "text-brand-foreground",
		glow: "from-brand/25",
	},
	"major-augment": {
		name: "text-major-augment-foreground decoration-major-augment",
		label: "text-major-augment-foreground",
		glow: "from-major-augment/25",
	},
	uncommon: {
		name: "text-tier-uncommon-foreground decoration-tier-uncommon",
		label: "text-tier-uncommon-foreground",
		glow: "from-tier-uncommon/25",
	},
	common: {
		name: "text-tier-common-foreground decoration-tier-common",
		label: "text-tier-common-foreground",
		glow: "from-tier-common/25",
	},
	rare: {
		name: "text-tier-rare-foreground decoration-tier-rare",
		label: "text-tier-rare-foreground",
		glow: "from-tier-rare/25",
	},
	epic: {
		name: "text-tier-epic-foreground decoration-tier-epic",
		label: "text-tier-epic-foreground",
		glow: "from-tier-epic/25",
	},
	legendary: {
		name: "text-tier-legendary-foreground decoration-tier-legendary",
		label: "text-tier-legendary-foreground",
		glow: "from-tier-legendary/25",
	},
	ultra: {
		name: "text-tier-ultra-foreground decoration-tier-ultra",
		label: "text-tier-ultra-foreground",
		glow: "from-tier-ultra/25",
	},
	"time-based": {
		name: "text-gum-time-based-foreground decoration-gum-time-based",
		label: "text-gum-time-based-foreground",
		glow: "from-gum-time-based/25",
	},
	"round-based": {
		name: "text-gum-round-based-foreground decoration-gum-round-based",
		label: "text-gum-round-based-foreground",
		glow: "from-gum-round-based/25",
	},
	immediate: {
		name: "text-gum-immediate-foreground decoration-gum-immediate",
		label: "text-gum-immediate-foreground",
		glow: "from-gum-immediate/25",
	},
	"player-activated": {
		name: "text-gum-player-activated-foreground decoration-gum-player-activated",
		label: "text-gum-player-activated-foreground",
		glow: "from-gum-player-activated/25",
	},
} satisfies Record<TipTone, { name: string; label: string; glow: string }>)

const zombieTone = classTable({
	Normal: {
		name: "text-threat-low-foreground decoration-threat-low",
		glow: "from-threat-low/25",
	},
	Special: {
		name: "text-threat-medium-foreground decoration-threat-medium",
		glow: "from-threat-medium/25",
	},
	Elite: {
		name: "text-threat-high-foreground decoration-threat-high",
		glow: "from-threat-high/25",
	},
	Boss: {
		name: "text-threat-extreme-foreground decoration-threat-extreme",
		glow: "from-threat-extreme/25",
	},
} satisfies Record<TipOf<"Zombie">["type"], { name: string; glow: string }>)

/** How a tip's item looks where a sentence names it. */
export const tipTrigger = (tip: Tip) =>
	Match.value(tip).pipe(
		Match.tagsExhaustive({
			Gear: ({ image }) => ({ icon: image, isPadded: false, class: toneClasses.item.name }),
			Collectible: ({ image, isPadded, tone }) => ({
				icon: image,
				isPadded,
				class: toneClasses[tone].name,
			}),
			Zombie: ({ type }) => ({ icon: null, isPadded: false, class: zombieTone[type].name }),
			WeaponBuild: () => ({ icon: null, isPadded: false, class: toneClasses.item.name }),
		}),
	)

const Heading = <M>(
	h: Html.H<M>,
	{ eyebrow, title }: { readonly eyebrow: Slot<M>; readonly title: string },
) =>
	h.div
		.class(cn("flex flex-col gap-1 px-4 pt-3"))
		.children(
			eyebrow,
			h.h3.class(cn("text-lg leading-tight font-semibold text-balance")).children(title),
		)

const Strip = <M>(
	h: Html.H<M>,
	{
		image,
		title,
		eyebrow,
	}: { readonly image: ImagePaths; readonly title: string; readonly eyebrow: Slot<M> },
) =>
	h.div
		.class(cn("flex items-center gap-3 border-b border-brand/25 bg-brand/10 px-4 py-3"))
		.children(
			IconImage(h, {
				image,
				alt: `${title} Image`,
				width: 40,
				height: 40,
				sizes: "80px",
				class: cn("size-10 shrink-0 object-contain"),
			}),
			h.div
				.class(cn("flex min-w-0 flex-col gap-0.5"))
				.children(
					h.h3.class(cn("text-base leading-tight font-semibold text-balance")).children(title),
					eyebrow,
				),
		)

const Text = <M>(h: Html.H<M>, text: string) =>
	h.p.class(cn("px-4 pt-3 text-[13px] leading-5 text-foreground/80")).children(text)

const Section = <M>(
	h: Html.H<M>,
	{
		label,
		labelClass = "text-muted-foreground",
		content,
	}: { readonly label: string; readonly labelClass?: string; readonly content: Slot<M> },
) =>
	h.section
		.class(cn("mt-3 border-t border-border/60 px-4 pt-3"))
		.children(
			h.h4
				.class(cn("mb-2 text-[11px] font-semibold tracking-[0.08em] uppercase", labelClass))
				.children(label),
			content,
		)

/** Draws the name of another item, which opens its own tip. */
export type DrawTip<M> = (key: TipKey) => Drawn<M>

const GearCard = <M>(h: Html.H<M>, tip: TipOf<"Gear">, drawTip: DrawTip<M>) => {
	const augments = (
		type: "Major" | "Minor",
		keys: ReadonlyArray<TipKey>,
		tone: "item" | "major-augment",
	) =>
		keys.length > 0 &&
		Section(h, {
			label: `${type} augments`,
			labelClass: toneClasses[tone].label,
			content: h.div
				.class(cn("flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-medium"))
				.children(...Arr.map(keys, drawTip)),
		})

	return [
		Strip(h, {
			image: tip.image,
			title: tip.title,
			eyebrow: TooltipEyebrow(h, [{ text: tip.kind, class: brandText }]),
		}),
		Text(h, tip.description),
		tip.modifier !== null &&
			Section(h, {
				label: "Modifier",
				labelClass: brandText,
				content: h.p.class(cn("text-[13px] leading-5 text-foreground/80")).children(tip.modifier),
			}),
		augments("Major", tip.majorAugments, "major-augment"),
		augments("Minor", tip.minorAugments, "item"),
	]
}

const CollectibleCard = <M>(h: Html.H<M>, tip: TipOf<"Collectible">) => [
	ArtBanner(h, { image: tip.image, alt: `${tip.title} Image`, glow: toneClasses[tip.tone].glow }),
	Heading(h, {
		title: tip.title,
		eyebrow: TooltipEyebrow(
			h,
			Arr.map(tip.labels, ({ text, tone }) => ({ text, class: toneClasses[tone].label })),
		),
	}),
	Text(h, tip.description),
]

const ZombieCard = <M>(h: Html.H<M>, tip: TipOf<"Zombie">, drawTip: DrawTip<M>) => {
	const none = h.span.class(cn("font-normal text-muted-foreground")).children("None")

	const fact = (label: string, value: Slot<M>) => [
		h.dt.class(cn("text-muted-foreground")).children(label),
		h.dd.class(cn("font-medium")).children(value),
	]

	return [
		ArtBanner(h, {
			image: tip.image,
			alt: `${tip.title} Image`,
			glow: zombieTone[tip.type].glow,
			fit: tip.crop === "center" ? "portrait-center" : "portrait",
		}),
		// The meters stand in for the eyebrow: the type would only repeat what they show.
		Heading(h, {
			title: tip.title,
			eyebrow: h.div
				.class(cn("flex items-center gap-3"))
				.children(ZombieTypeMeter(h, { type: tip.type }), SpeedMeter(h, { speed: tip.speed })),
		}),
		h.dl
			.class(cn("grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1.5 px-4 pt-3 text-[13px]"))
			.children(
				...fact(
					"Weak points",
					// Red like the bestiary entry; a muted None so it doesn't read as a weak point.
					tip.weakPoints.length > 0
						? h.span
								.class(cn("text-threat-extreme-foreground"))
								.children(Arr.join(tip.weakPoints, " · "))
						: none,
				),
				...fact(
					"Weaknesses",
					tip.weaknesses.length > 0
						? h.span
								.class(cn("flex flex-wrap gap-x-3 gap-y-1"))
								.children(...Arr.map(tip.weaknesses, drawTip))
						: none,
				),
			),
		h.div
			.class(cn("mt-4 flex items-center justify-end border-t border-border/60 px-4 py-2.5"))
			.attr("data-slot", "tip-footer")
			.children(
				h.a
					.class(
						cn(
							"flex items-center gap-1 text-xs font-medium text-brand-700 underline-offset-4 hover:underline dark:text-brand-500",
						),
					)
					.attr("href", AppRoute.Zombie.href({ params: { zombieId: tip.id } }))
					.children("View in bestiary", Icon(h, ArrowRight, cn("size-3.5"))),
			),
	]
}

const WeaponBuildCard = <M>(h: Html.H<M>, tip: TipOf<"WeaponBuild">) => [
	ArtBanner(h, { image: tip.image, alt: tip.title, glow: toneClasses.item.glow, fit: "wide" }),
	Heading(h, {
		title: tip.title,
		eyebrow: TooltipEyebrow(h, [{ text: "Weapon build", class: brandText }]),
	}),
	tip.buildCode !== null && BuildCode(h, { props: { code: tip.buildCode } }),
	tip.attachments.length > 0 &&
		Section(h, {
			label: "Attachments",
			content: h.ul
				.class(cn("flex flex-col gap-1.5"))
				.children(
					...Arr.map(tip.attachments, ({ title, type }) =>
						h.li
							.class(cn("flex items-baseline justify-between gap-4"))
							.children(
								h.span.class(cn("text-[13px] font-medium")).children(title),
								h.span
									.class(
										cn(
											"shrink-0 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase",
										),
									)
									.children(type),
							),
					),
				),
		}),
	tip.buildCode === null && tip.attachments.length === 0 && Text(h, "Stock configuration"),
]

/** The card a tip opens. `drawTip` draws the items its text names in turn. */
export const TipCard = <M>(h: Html.H<M>, tip: Tip, drawTip: DrawTip<M>) =>
	h.div
		// The last block gets the bottom padding, unless the card ends in a footer.
		.class(cn("flex flex-col pb-4 has-[>[data-slot=tip-footer]]:pb-0"))
		.children(
			...Match.value(tip).pipe(
				Match.tagsExhaustive({
					Gear: tip => GearCard(h, tip, drawTip),
					Collectible: tip => CollectibleCard(h, tip),
					Zombie: tip => ZombieCard(h, tip, drawTip),
					WeaponBuild: tip => WeaponBuildCard(h, tip),
				}),
			),
		)
