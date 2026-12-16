import { Schema } from "effect"
import { AotrtChemical } from "@/data/solvers/aotrt-chemical"

// The components a guide can use, as Markdown islands. The build checks every guide against this
// list, so it stays free of views and data.

/** Islands on a line of their own, such as `::Image{src="…" caption="…"}`. */
export const GuideIslands = {
	Image: Schema.Struct({
		src: Schema.TemplateLiteral(["/", Schema.String]),
		caption: Schema.optionalKey(Schema.String),
		alt: Schema.optionalKey(Schema.String),
		/** The file's own width, which the build adds. Guides never write it. */
		width: Schema.optionalKey(Schema.FiniteFromString),
	}),
	/** A `:::Carousel` block holds its `::Image` lines. */
	Carousel: Schema.Struct({}),
	YouTube: Schema.Struct({
		video: Schema.String,
		title: Schema.optionalKey(Schema.String),
		/** Extracted from `video` at build time so invalid links fail the build. Guides never write it. */
		id: Schema.optionalKey(Schema.String),
		/** Extracted from `video`'s `t` / `start` query parameter at build time. Guides never write it. */
		start: Schema.optionalKey(Schema.FiniteFromString),
	}),
	ChalkboardCode: Schema.Struct({}),
	ChemicalTool: Schema.Struct({ chemical: AotrtChemical }),
	DiskPuzzle: Schema.Struct({}),
	DravakarPuzzle: Schema.Struct({}),
	KowakujoSolver: Schema.Struct({}),
	NumberTool: Schema.Struct({}),
	PillarSolver: Schema.Struct({}),
	ReckoningCode: Schema.Struct({}),
	StatueSolver: Schema.Struct({}),
	TerminusCode: Schema.Struct({}),
	ValveSolver: Schema.Struct({}),
}

const Item = Schema.Struct({ id: Schema.String })

/** An item whose stats differ between games. Without `game` it shows as in its first one. */
const ItemInGame = Schema.Struct({ id: Schema.String, game: Schema.optionalKey(Schema.String) })

/** The game items a guide can name inside a sentence, such as `:Perk{id="juggernog"}`. Each opens a card. */
export const TipIslands = {
	AmmoMod: ItemInGame,
	Augment: ItemInGame,
	Elixir: Item,
	FateAndFortuneCard: Item,
	FieldUpgrade: ItemInGame,
	Gobblegum: ItemInGame,
	Perk: ItemInGame,
	WeaponBuild: Item,
	Zombie: ItemInGame,
}

export type TipName = keyof typeof TipIslands

/** Islands inside a line or a table cell. */
export const GuideInlineIslands = {
	...TipIslands,
	/** `:PerkList[…]` stacks the perks in its label. */
	PerkList: Schema.Struct({}),
	/** `:Sub[3]` lowers its label, as in H₂O. */
	Sub: Schema.Struct({}),
}
