import { Schema } from "effect"

// The Markdown vocabulary of the guides, shared by the build and the page. It stays free of
// components so the Vite config can import it.

const Game = Schema.optionalKey(Schema.String)

/** Islands on a line of their own. `::Image` may sit inside a `:::Carousel`. */
export const GuideIslands = {
	Image: Schema.Struct({
		src: Schema.String,
		caption: Schema.optionalKey(Schema.String),
		alt: Schema.optionalKey(Schema.String),
		/** The source width, which the build adds. Guides never write it. */
		width: Schema.optionalKey(Schema.FiniteFromString),
	}),
	Carousel: Schema.Struct({}),
	YouTube: Schema.Struct({ video: Schema.String }),
}

/** Islands inside a line or a table cell. `:PerkList[...]` stacks the perks in its label. */
export const GuideInlineIslands = {
	Zombie: Schema.Struct({ id: Schema.String, game: Game }),
	Perk: Schema.Struct({ id: Schema.String, game: Game }),
	Elixir: Schema.Struct({ id: Schema.String }),
	PerkList: Schema.Struct({}),
}

/** The tooltip islands, which share one popover on the page. */
export const TipName = Schema.Literals(["Zombie", "Perk", "Elixir"])

export type TipName = typeof TipName.Type
