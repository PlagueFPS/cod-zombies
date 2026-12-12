import type { ZombieSpeed, ZombieType } from "@/data/zombies"
import type { GuideIslands } from "@/guides/vocabulary"
import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { Markdown } from "effect/ui/html"
import { Array as Arr, Data, String as Str } from "effect"

/** A color a game item wears: its rarity, its type, or the site's own. `item` is for what has neither. */
export type TipTone =
	| "item"
	| "brand"
	| "major-augment"
	| "uncommon"
	| "common"
	| "rare"
	| "epic"
	| "legendary"
	| "ultra"
	| "time-based"
	| "round-based"
	| "immediate"
	| "player-activated"

/** Where a guide's tip table holds another tip, such as a perk's augment. */
export type TipKey = string

/** What one tip shows, resolved at build time so a page never ships the item registries. */
export type Tip = Data.TaggedEnum<{
	/** A perk, ammo mod or field upgrade, whose augments have cards of their own. */
	Gear: {
		readonly kind: "Perk" | "Ammo mod" | "Field upgrade"
		readonly title: string
		readonly image: ImagePaths
		readonly description: string
		readonly modifier: string | null
		readonly majorAugments: ReadonlyArray<TipKey>
		readonly minorAugments: ReadonlyArray<TipKey>
	}
	/** A gobblegum, elixir, card or augment: art, a colored line above the title, and what it does. */
	Collectible: {
		readonly title: string
		readonly image: ImagePaths
		readonly description: string
		readonly tone: TipTone
		readonly labels: ReadonlyArray<{ readonly text: string; readonly tone: TipTone }>
		/** The art sits inside wide transparent padding, so its icon is drawn larger. */
		readonly isPadded: boolean
	}
	Zombie: {
		readonly id: string
		readonly title: string
		readonly image: ImagePaths
		/** Where a crop of the image is anchored. */
		readonly crop: "top" | "center"
		readonly type: ZombieType
		readonly speed: ZombieSpeed
		readonly weakPoints: ReadonlyArray<string>
		readonly weaknesses: ReadonlyArray<TipKey>
	}
	WeaponBuild: {
		readonly title: string
		readonly image: ImagePaths
		readonly buildCode: string | null
		readonly attachments: ReadonlyArray<{ readonly title: string; readonly type: string }>
	}
}>

export const Tip = Data.taggedEnum<Tip>()

export type TipOf<Tag extends Tip["_tag"]> = Extract<Tip, { readonly _tag: Tag }>

export interface GuideHeading {
	readonly level: 2 | 3 | 4
	readonly text: string
	readonly id: string
}

/** An image as its `::Image` line gives it. */
export type GuideImage = typeof GuideIslands.Image.Type

/** What a guide's `.md` file compiles to. Everything in it is JSON. */
export interface Guide {
	readonly document: Markdown.DocumentEncoded
	/** The slides of each `:::Carousel`, in document order. */
	readonly carousels: ReadonlyArray<ReadonlyArray<GuideImage>>
	readonly headings: ReadonlyArray<GuideHeading>
	readonly minutesToRead: number
	/** When the guide last changed, in epoch milliseconds. */
	readonly lastModified: number
	/** Every tip the guide can open, the ones inside other tips included. */
	readonly tips: Readonly<Record<TipKey, Tip>>
}

/** The table key of an item, as the game's own version of it when a game is named. */
export const tipKey = (name: string, id: string, game: string | undefined): TipKey =>
	game === undefined ? `${name}/${id}` : `${name}/${id}/${game}`

const plainText = (nodes: ReadonlyArray<Markdown.Inline>): string =>
	Arr.join(
		Arr.map(nodes, node =>
			"value" in node ? node.value : "content" in node ? plainText(node.content) : "",
		),
		"",
	)

export const textOf = (nodes: ReadonlyArray<Markdown.Inline>) => Str.trim(plainText(nodes))
