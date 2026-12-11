import type { TipName } from "./islands"
import { Array as Arr, Schema } from "effect"

/** An icon and its responsive sources, resolved at build time. */
const Icon = Schema.Struct({ src: Schema.String, srcset: Schema.NullOr(Schema.String) })

/**
 * What one tooltip shows, with only the fields its card needs. The generator writes one for every
 * tooltip a guide uses, so a page never ships the whole registries.
 */
export const ZombieTip = Schema.TaggedStruct("Zombie", {
	title: Schema.String,
	type: Schema.Literals(["Normal", "Special", "Elite", "Boss"]),
	image: Icon,
	weakPoints: Schema.Array(Schema.String),
	weaknesses: Schema.Array(Schema.String),
})

export const PerkTip = Schema.TaggedStruct("Perk", {
	title: Schema.String,
	image: Icon,
	description: Schema.String,
	modifier: Schema.NullOr(Schema.String),
})

export const ElixirTip = Schema.TaggedStruct("Elixir", {
	title: Schema.String,
	rarity: Schema.Literals(["Classic", "Common", "Rare", "Legendary", "Epic"]),
	image: Icon,
	description: Schema.String,
})

export const TipData = Schema.Union([ZombieTip, PerkTip, ElixirTip])

export type TipData = typeof TipData.Type

export const TipTable = Schema.Record(Schema.String, TipData)

/** The table key of a tooltip island, from its attributes. */
export const tipKey = (name: TipName, id: string, game: string | undefined): string =>
	Arr.join([name, id, game ?? ""], "~")
