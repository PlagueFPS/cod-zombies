import type { TipName } from "./islands"
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Array as Arr, Match, Option, Record as Rec, Schema } from "effect"
import { type TipData, TipTable, tipKey } from "./tip-data"
import table from "./tips.gen.json"

/**
 * The tooltips the guides use, from `scripts/generate-guide-tips.ts`. The page needs them to
 * render, so a file that fails to decode stops the module from loading.
 */
// oxlint-disable-next-line effecttsgo/schema-sync -- a build file, decoded once at module load
const tips = Schema.decodeUnknownSync(TipTable)(table)

/** What a tooltip shows: its trigger in the prose, and the card it opens. */
export interface Tip {
	readonly title: string
	readonly icon: string | undefined
	/** Classes for the trigger's text. */
	readonly tone: string
	readonly card: <M>(h: Html.H<M>) => View.Content<M>
}

const icon = <M>(
	h: Html.H<M>,
	image: { src: string; srcset: string | null },
	size: number,
	className: string,
) =>
	h.img.class(className).attrs({
		src: image.src,
		srcset: image.srcset ?? undefined,
		sizes: `${size}px`,
		alt: "",
		loading: "lazy",
		decoding: "async",
	})

const zombieTone = {
	Normal: "text-threat-low-foreground decoration-threat-low",
	Special: "text-threat-medium-foreground decoration-threat-medium",
	Elite: "text-threat-high-foreground decoration-threat-high",
	Boss: "text-threat-extreme-foreground decoration-threat-extreme",
} as const

const rarityTone = {
	Classic: "text-tier-uncommon-foreground decoration-tier-uncommon",
	Common: "text-tier-common-foreground decoration-tier-common",
	Rare: "text-tier-rare-foreground decoration-tier-rare",
	Legendary: "text-tier-epic-foreground decoration-tier-epic",
	Epic: "text-tier-legendary-foreground decoration-tier-legendary",
} as const

const badge = <M>(h: Html.H<M>, text: string) =>
	h.span
		.class(
			"rounded-md border border-threat-extreme/40 bg-threat-extreme/15 px-2 py-0.5 text-xs font-semibold text-threat-extreme-foreground",
		)
		.children(text)

const heading = <M>(h: Html.H<M>, text: string) =>
	h.h3.class("mb-2 text-sm font-semibold text-foreground").children(text)

const tipFrom = (data: TipData): Tip =>
	Match.value(data).pipe(
		Match.tagsExhaustive({
			Zombie: zombie => ({
				title: zombie.title,
				icon: undefined,
				tone: zombieTone[zombie.type],
				card: <M>(h: Html.H<M>) =>
					h.div
						.class("grid grid-cols-2 gap-2 p-3 text-left")
						.children(
							h.div.children(
								h.p.class(`text-lg font-bold ${zombieTone[zombie.type]}`).children(zombie.title),
								h.p.class("text-xs text-muted-foreground").children(zombie.type),
								icon(
									h,
									zombie.image,
									272,
									"mt-2 aspect-square w-full rounded-lg object-cover object-top",
								),
							),
							h.div
								.class("flex flex-col gap-4")
								.children(
									h.div.children(
										heading(h, "Weak Points"),
										h.div
											.class("flex flex-wrap gap-2")
											.children(
												...Arr.map(
													zombie.weakPoints.length > 0 ? zombie.weakPoints : ["None"],
													point => badge(h, point),
												),
											),
									),
									h.div.children(
										heading(h, "Elemental Weaknesses"),
										h.p
											.class("text-sm")
											.children(
												zombie.weaknesses.length > 0
													? Arr.join(zombie.weaknesses, ", ")
													: "No elemental weaknesses",
											),
									),
								),
						),
			}),
			Perk: perk => ({
				title: perk.title,
				icon: perk.image.src,
				tone: "text-tooltip-foreground decoration-tooltip-foreground",
				card: <M>(h: Html.H<M>) =>
					h.div
						.class("flex flex-col items-center px-4 py-2 text-center")
						.children(
							icon(h, perk.image, 64, "h-20 w-auto p-2"),
							h.p.class("text-lg font-bold text-foreground").children(perk.title),
							h.p.class("my-2 text-sm text-foreground").children(perk.description),
							...(perk.modifier === null
								? []
								: [
										h.blockquote
											.class(
												"mt-4 rounded-lg border border-brand-border bg-brand-surface p-4 text-left text-sm text-brand-foreground",
											)
											.children(
												h.span.class("mr-1 font-bold text-brand").children("MODIFIER:"),
												perk.modifier,
											),
									]),
						),
			}),
			Elixir: elixir => ({
				title: elixir.title,
				icon: elixir.image.src,
				tone: rarityTone[elixir.rarity],
				card: <M>(h: Html.H<M>) =>
					h.div
						.class("flex flex-col items-center px-4 py-2 text-center")
						.children(
							h.p.class("self-start text-xs font-semibold uppercase").children(elixir.rarity),
							icon(h, elixir.image, 96, "h-24 w-auto p-2"),
							h.p.class(`text-lg font-bold ${rarityTone[elixir.rarity]}`).children(elixir.title),
							h.p.class("mt-4 pb-6 text-sm").children(elixir.description),
						),
			}),
		}),
	)

/** The tooltip an island names, if its id is in the data. */
export const tipOf = (name: TipName, id: string, game: string | undefined): Option.Option<Tip> =>
	Option.map(Rec.get(tips, tipKey(name, id, game)), tipFrom)
