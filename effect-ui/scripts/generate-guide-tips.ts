/**
 * Writes the data of every tooltip the guides use to `src/guides/tips.gen.json`, so a guide
 * page ships those few records instead of the whole zombie, perk and elixir registries.
 *
 *     bun effect-ui/scripts/generate-guide-tips.ts
 *
 * A test fails when the file is out of date with the guides or the registries.
 */
import { BunRuntime, BunServices } from "@effect/platform-bun"
import {
	Array as Arr,
	Effect,
	FileSystem,
	Match,
	Option,
	Path,
	Predicate,
	Record as Rec,
	Schema,
	String as Str,
} from "effect"
import { type Markdown, MarkdownParser } from "effect/ui/html"
import { getAmmoModByKey } from "@/data/ammo-mods"
import { getElixirByKey } from "@/data/elixirs"
import { getPerkByKey } from "@/data/perks"
import { resolveGameVariantOption } from "@/data/registry-helpers"
import { getWeakPointByKey } from "@/data/weak-points"
import { getZombieByKey } from "@/data/zombies"
import { generateImgAttrs } from "@/lib/generate-img-attrs"
import { GuideInlineIslands, GuideIslands, TipName } from "../src/guides/islands"
import {
	ElixirTip,
	PerkTip,
	type TipData,
	TipTable,
	ZombieTip,
	tipKey,
} from "../src/guides/tip-data"

const iconOf = (src: string, size: number) => ({
	src,
	srcset: generateImgAttrs(src, `${size}px`).srcSet ?? null,
})

const resolvers: Record<TipName, (id: string, game: string | undefined) => Option.Option<TipData>> =
	{
		Zombie: (id, game) => {
			const base = getZombieByKey(id)
			const context = game ?? base.pipe(Option.flatMap(z => Arr.head(z.games))).valueOrUndefined

			return Option.map(resolveGameVariantOption(base, context), z =>
				ZombieTip.make({
					title: z.title,
					type: z.type,
					image: iconOf(z.image, 272),
					weakPoints: Arr.flatMap(z.weakPoints, key =>
						Option.toArray(Option.map(getWeakPointByKey(key), point => point.title)),
					),
					weaknesses: Arr.flatMap(z.elementalWeakness, key =>
						Option.toArray(Option.map(getAmmoModByKey(key, context), mod => mod.title)),
					),
				}),
			)
		},
		Perk: (id, game) =>
			Option.map(getPerkByKey(id, game), p =>
				PerkTip.make({
					title: p.title,
					image: iconOf(p.image, 64),
					description: p.description,
					modifier: Option.getOrNull(p.modifier),
				}),
			),
		Elixir: id =>
			Option.map(getElixirByKey(id), e =>
				ElixirTip.make({
					title: e.title,
					rarity: e.rarity,
					image: iconOf(e.image, 96),
					description: e.description,
				}),
			),
	}

const isTipName = Schema.is(TipName)

/** Every inline island in some inline nodes, nested ones included, in document order. */
const inInlines = (inlines: ReadonlyArray<Markdown.Inline>): ReadonlyArray<Markdown.InlineIsland> =>
	Arr.flatMap(inlines, node =>
		Predicate.isTagged(node, "InlineIsland")
			? [node, ...inInlines(node.content)]
			: "content" in node
				? inInlines(node.content)
				: [],
	)

/** Every inline island in some blocks, in document order. */
const inBlocks = (blocks: ReadonlyArray<Markdown.Block>): ReadonlyArray<Markdown.InlineIsland> =>
	Arr.flatMap(blocks, block =>
		Match.value(block).pipe(
			Match.tags({
				Heading: ({ content }) => inInlines(content),
				Paragraph: ({ content }) => inInlines(content),
				List: ({ items }) => Arr.flatMap(items, item => inBlocks(item.blocks)),
				Blockquote: ({ blocks }) => inBlocks(blocks),
				Island: ({ blocks }) => inBlocks(blocks),
				Table: ({ headerRow, bodyRows }) =>
					Arr.flatMap([headerRow, ...bodyRows], row =>
						Arr.flatMap(row.cells, cell => inInlines(cell.content)),
					),
			}),
			Match.orElse(() => []),
		),
	)

/** The tooltip table for some guides' Markdown. It throws on an id that isn't in the data. */
export const tipsOf = (guides: ReadonlyArray<string>): Record<string, TipData> =>
	Rec.fromEntries(
		Arr.flatMap(guides, source =>
			Arr.flatMap(
				inBlocks(
					MarkdownParser.parseMarkdown(source, {
						islands: GuideIslands,
						inlineIslands: GuideInlineIslands,
					}).blocks,
				),
				({ name, attributes: { id = "", game } }) =>
					isTipName(name)
						? [
								[
									tipKey(name, id, game),
									Option.getOrThrowWith(
										resolvers[name](id, game),
										() => new Error(`No ${name} has the id "${id}"`),
									),
								] as const,
							]
						: [],
			),
		),
	)

/** The file's text: JSON, one field per line, so a change shows as a small diff. */
const encodeTable = Schema.encodeEffect(Schema.fromJsonString(TipTable, { space: "\t" }))

const program = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem
	const path = yield* Path.Path
	const dir = path.join(import.meta.dirname, "../src/guides")
	const entries = yield* fs.readDirectory(dir)
	const files = Arr.filter(entries, Str.endsWith(".md"))

	const guides = yield* Effect.forEach(files, file => fs.readFileString(path.join(dir, file)), {
		concurrency: "unbounded",
	})

	const json = yield* encodeTable(tipsOf(guides))

	yield* fs.writeFileString(path.join(dir, "tips.gen.json"), `${json}\n`)
})

if (import.meta.main) program.pipe(Effect.provide(BunServices.layer), BunRuntime.runMain)
