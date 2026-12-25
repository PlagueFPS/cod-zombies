import type { AugmentTuple } from "@/data/augments"
import type { ElixirRarity } from "@/data/elixirs"
import type {
	FateAndFortuneCardRarity,
	FateAndFortuneCardType,
} from "@/data/fate-and-fortune-cards"
import type { GobblegumRarity, GobblegumType } from "@/data/gobblegum"
import type { RegistryKeyInput } from "@/data/registry-helpers"
import type { Guide, GuideHeading, GuideImage, TipKey, TipOf, TipTone } from "@/guides/guide"
import {
	Array as Arr,
	Match,
	Option,
	Predicate,
	Record as Rec,
	Result,
	Schema,
	String as Str,
	pipe,
} from "effect"
import { Markdown, MarkdownParser } from "effect/ui/html"
import { getAmmoModByKey } from "@/data/ammo-mods"
import { getAugmentByKey } from "@/data/augments"
import { getElixirByKey } from "@/data/elixirs"
import { getFateAndFortuneCardByKey } from "@/data/fate-and-fortune-cards"
import { getFieldUpgradeByKey } from "@/data/field-upgrades"
import { type GameKey, getGameByKey } from "@/data/games"
import { getGobblegumByKey } from "@/data/gobblegum"
import lastModified from "@/data/last-modified.json" with { type: "json" }
import { getPerkByKey } from "@/data/perks"
import { resolveGameVariantOption } from "@/data/registry-helpers"
import { getWeakPointByKey } from "@/data/weak-points"
import { getWeaponBuildByKey } from "@/data/weapon-builds"
import { getZombieByKey, getZombies, getZombieWeaknesses } from "@/data/zombies"
import { Tip, textOf, tipKey } from "@/guides/guide"
import { GuideInlineIslands, GuideIslands, TipIslands, type TipName } from "@/guides/vocabulary"
import { CONTENT_IMAGE_WIDTHS } from "@/types/generated/content-image-widths.gen"
import { getYouTubeStartSeconds, getYouTubeVideoId, slugify } from "@/utils/format"

// Runs in the build only. It reads every item registry, which no page should ship.

/** A guide that names something which doesn't exist. */
export class GuideError extends Schema.TaggedError<GuideError, { readonly brand: unique symbol }>()(
	"GuideError",
	{ message: Schema.String },
) {}

type Game = RegistryKeyInput<GameKey> | undefined

/** A tip, with the items its own card opens. */
interface Resolved {
	readonly tip: Tip
	readonly opens: ReadonlyArray<ItemRef>
}

interface ItemRef {
	readonly name: TipName
	readonly id: string
	readonly game: Game
}

const refKey = ({ name, id, game }: ItemRef): TipKey => tipKey(name, id, game)

const augmentsOf = (augments: Option.Option<AugmentTuple>, game: Game) => {
	const all = Arr.getSomes(
		Arr.map(
			Arr.filter(
				Option.getOrElse(augments, () => []),
				Predicate.isNotUndefined,
			),
			key => getAugmentByKey(key, game),
		),
	)

	const refs = (type: "Major" | "Minor"): ReadonlyArray<ItemRef> =>
		Arr.map(
			Arr.filter(all, augment => augment.type === type),
			({ id }) => ({ name: "Augment", id, game }),
		)

	return { major: refs("Major"), minor: refs("Minor") }
}

interface Gear {
	readonly title: string
	readonly image: TipOf<"Gear">["image"]
	readonly description: string
	readonly augments: Option.Option<AugmentTuple>
	readonly modifier?: Option.Option<string>
}

const gear =
	(kind: TipOf<"Gear">["kind"], game: Game) =>
	({ title, image, description, augments, modifier = Option.none() }: Gear): Resolved => {
		const { major, minor } = augmentsOf(augments, game)

		return {
			tip: Tip.Gear({
				kind,
				title,
				image,
				description,
				modifier: Option.getOrNull(modifier),
				majorAugments: Arr.map(major, refKey),
				minorAugments: Arr.map(minor, refKey),
			}),
			opens: [...major, ...minor],
		}
	}

const gumTypeTone = {
	"Time-Based": "time-based",
	"Round-Based": "round-based",
	Immediate: "immediate",
	"Player-Activated": "player-activated",
	Instant: "brand",
	Conditional: "brand",
} satisfies Record<GobblegumType, TipTone>

/** `null` for a rarity without a color of its own, where the gum's type picks the tone. */
const gumRarityTone = {
	Classic: null,
	Mega: null,
	"Rare-Mega": null,
	"Ultra-Rare Mega": null,
	Rare: "rare",
	Epic: "epic",
	Legendary: "legendary",
	Ultra: "ultra",
} satisfies Record<GobblegumRarity, TipTone | null>

const elixirTone = {
	Classic: "uncommon",
	Common: "common",
	Rare: "rare",
	Legendary: "epic",
	Epic: "legendary",
} satisfies Record<ElixirRarity, TipTone>

const cardTypeTone = {
	Fate: "uncommon",
	Fortune: "brand",
} satisfies Record<FateAndFortuneCardType, TipTone>

const cardRarityTone = {
	Common: "common",
	Rare: "rare",
	Legendary: "epic",
	Epic: "legendary",
} satisfies Record<FateAndFortuneCardRarity, TipTone>

const collectible = (
	{ title, image, description }: Pick<TipOf<"Collectible">, "title" | "image" | "description">,
	tone: TipTone,
	labels: TipOf<"Collectible">["labels"],
	isPadded = false,
): Resolved => ({
	tip: Tip.Collectible({ title, image, description, tone, labels, isPadded }),
	opens: [],
})

const resolve = ({ name, id, game }: ItemRef): Option.Option<Resolved> =>
	Match.value(name).pipe(
		Match.when("Perk", () => Option.map(getPerkByKey(id, game), gear("Perk", game))),
		Match.when("AmmoMod", () => Option.map(getAmmoModByKey(id, game), gear("Ammo mod", game))),
		Match.when("FieldUpgrade", () =>
			Option.map(getFieldUpgradeByKey(id, game), gear("Field upgrade", game)),
		),
		Match.when("Augment", () =>
			Option.map(getAugmentByKey(id, game), augment => {
				const tone = augment.type === "Major" ? "major-augment" : "item"

				return collectible(augment, tone, [{ text: `${augment.type} augment`, tone }])
			}),
		),
		Match.when("Gobblegum", () =>
			Option.map(getGobblegumByKey(id, game), gum => {
				const tone = gumRarityTone[gum.rarity] ?? gumTypeTone[gum.type]

				return collectible(gum, tone, [
					{ text: gum.rarity, tone },
					{ text: gum.type, tone },
				])
			}),
		),
		Match.when("Elixir", () =>
			Option.map(getElixirByKey(id), elixir => {
				const tone = elixirTone[elixir.rarity]

				return collectible(
					elixir,
					tone,
					[
						{ text: elixir.rarity, tone },
						{ text: "Elixir", tone },
					],
					true,
				)
			}),
		),
		Match.when("FateAndFortuneCard", () =>
			Option.map(getFateAndFortuneCardByKey(id), card => {
				const type = { text: card.type, tone: cardTypeTone[card.type] }

				// A Fortune card leads with its rarity. A Fate card has none, so its type stands alone.
				return Option.match(card.rarity, {
					onNone: () => collectible(card, type.tone, [type]),
					onSome: rarity => {
						const tone = cardRarityTone[rarity]

						return collectible(card, tone, [{ text: rarity, tone }, type])
					},
				})
			}),
		),
		Match.when("WeaponBuild", () =>
			Option.map(getWeaponBuildByKey(id), build => ({
				tip: Tip.WeaponBuild({
					title: build.title,
					image: build.image,
					buildCode: Option.getOrNull(build.buildCode),
					attachments: Arr.map(
						Option.getOrElse(build.attachments, () => []),
						({ title, type }) => ({ title, type }),
					),
				}),
				opens: [],
			})),
		),
		Match.when("Zombie", () => {
			const base = getZombieByKey(id)

			const inGame =
				game ??
				base.pipe(
					Option.flatMap(({ games }) => Arr.head(games)),
					Option.getOrUndefined,
				)

			return Option.map(resolveGameVariantOption(base, inGame), zombie => {
				const weaknesses: ReadonlyArray<ItemRef> = Arr.map(zombie.elementalWeakness, id => ({
					name: "AmmoMod",
					id,
					game: inGame,
				}))

				return {
					tip: Tip.Zombie({
						id: zombie.id,
						title: zombie.title,
						image: zombie.image,
						crop: zombie.imagePosition,
						type: zombie.type,
						speed: zombie.speed,
						weakPoints: Arr.map(
							Arr.getSomes(Arr.map(zombie.weakPoints, key => getWeakPointByKey(key))),
							({ title }) => title,
						),
						weaknesses: Arr.map(weaknesses, refKey),
					}),
					opens: weaknesses,
				}
			})
		}),
		Match.exhaustive,
	)

/** The tips for some items, and for the items their cards open in turn. */
export const tipsFor = (items: ReadonlyArray<ItemRef>): Record<TipKey, Tip> => {
	const tips: Record<TipKey, Tip> = {}
	const queue = [...items]

	for (let item = queue.pop(); item !== undefined; item = queue.pop()) {
		const key = refKey(item)

		if (key in tips) continue

		const isKnownGame = item.game === undefined || Option.isSome(getGameByKey(item.game))

		const { tip, opens } = resolve(item).pipe(
			Option.filter(() => isKnownGame),
			Option.getOrThrowWith(() => GuideError.make({ message: `There is no ${key}` })),
		)

		tips[key] = tip
		queue.push(...opens)
	}

	return tips
}

type Node = Markdown.Block | Markdown.Inline

const childrenOf = (node: Node): ReadonlyArray<Node> =>
	Match.value(node).pipe(
		Match.tags({
			List: ({ items }) => Arr.flatMap(items, ({ blocks }) => blocks),
			Blockquote: ({ blocks }) => blocks,
			Island: ({ blocks }) => blocks,
			Table: ({ headerRow, bodyRows }) =>
				Arr.flatMap([headerRow, ...bodyRows], ({ cells }) =>
					Arr.flatMap(cells, ({ content }) => content),
				),
		}),
		Match.orElse(node => ("content" in node ? node.content : [])),
	)

/** Every node in document order, without the insides of those `skip` picks. */
const nodesIn = (
	nodes: ReadonlyArray<Node>,
	skip: (node: Node) => boolean = () => false,
): ReadonlyArray<Node> =>
	Arr.flatMap(nodes, node => (skip(node) ? [] : [node, ...nodesIn(childrenOf(node), skip)]))

const isText = Predicate.or(Predicate.isTagged("Text"), Predicate.isTagged("InlineCode"))

const textsIn = (nodes: ReadonlyArray<Node>): ReadonlyArray<string> =>
	Arr.flatMap(nodes, node => (isText(node) ? [node.value] : []))

const headingsOf = ({ blocks }: Markdown.Document): ReadonlyArray<GuideHeading> =>
	Arr.flatMap(nodesIn(blocks), node => {
		if (!Predicate.isTagged(node, "Heading")) return []

		const { level, content } = node
		const text = textOf(content)

		return (level === 2 || level === 3 || level === 4) && text !== ""
			? [{ level, text, id: slugify(text) }]
			: []
	})

const WORDS_PER_MINUTE = 200

const countWords = (text: string) =>
	Arr.filter(pipe(text, Str.trim, Str.split(/\s+/)), Str.isNonEmpty).length

/** Tables and code are looked up rather than read, so their words don't count. */
const minutesToRead = ({ blocks }: Markdown.Document) => {
	const prose = nodesIn(
		blocks,
		Predicate.or(Predicate.isTagged("Table"), Predicate.isTagged("CodeBlock")),
	)

	const words = Arr.reduce(textsIn(prose), 0, (total, text) => total + countWords(text))

	return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE))
}

const isTipName = (name: string): name is TipName => name in TipIslands

const itemsIn = ({ blocks }: Markdown.Document): ReadonlyArray<ItemRef> =>
	Arr.flatMap(nodesIn(blocks), node =>
		Predicate.isTagged(node, "InlineIsland") && isTipName(node.name)
			? [{ name: node.name, id: node.attributes["id"] ?? "", game: node.attributes["game"] }]
			: [],
	)

const decodeImage = Schema.decodeUnknownOption(GuideIslands.Image)

/** Images outside `/content` have no entry, as their sizes are looked up by name on the page. */
const widthOf = (src: string) => Rec.get<string, number>(CONTENT_IMAGE_WIDTHS, src)

/**
 * Adds each image's own width, validates and enriches YouTube embeds with their video id, start
 * offset and preceding heading title, and moves carousel slides into `carousels`.
 */
const withImages = (document: Markdown.Document) => {
	const carousels: Array<ReadonlyArray<GuideImage>> = []

	const image = (attributes: Readonly<Record<string, string>>) =>
		Option.match(widthOf(attributes["src"] ?? ""), {
			onNone: () => attributes,
			onSome: width => ({ ...attributes, width: String(width) }),
		})

	const youtube = (attributes: Readonly<Record<string, string>>, heading: string | undefined) => {
		const video = attributes["video"] ?? ""
		const id = getYouTubeVideoId(video)

		if (id === null || id === undefined) {
			throw GuideError.make({ message: `Invalid YouTube video URL: ${video}` })
		}

		const start = getYouTubeStartSeconds(video)
		const title = attributes["title"] ?? heading
		let next = Rec.set(attributes, "id", id)

		if (title !== undefined && title !== "") next = Rec.set(next, "title", title)

		if (start !== null) next = Rec.set(next, "start", String(start))

		return next
	}

	const convert = (blocks: ReadonlyArray<Markdown.Block>): ReadonlyArray<Markdown.Block> =>
		Arr.map(blocks, (block, index) => {
			if (!Predicate.isTagged(block, "Island")) return block

			if (block.name === "Image") return { ...block, attributes: image(block.attributes) }

			if (block.name === "YouTube") {
				const previous = blocks[index - 1]

				const heading =
					previous !== undefined && Predicate.isTagged(previous, "Heading")
						? textOf(previous.content)
						: undefined

				return { ...block, attributes: youtube(block.attributes, heading) }
			}

			if (block.name !== "Carousel") return block

			carousels.push(
				Arr.flatMap(block.blocks, slide =>
					Predicate.isTagged(slide, "Island") && slide.name === "Image"
						? [Option.getOrThrow(decodeImage(image(slide.attributes)))]
						: [],
				),
			)

			return { ...block, blocks: [] }
		})

	return { document: { blocks: convert(document.blocks) }, carousels }
}

/** What a zombie's own page names next to its guide: its weaknesses in each of its games. */
const weaknessesFor = (name: string): ReadonlyArray<ItemRef> =>
	Arr.flatMap(getZombies(), zombie =>
		zombie.combatStrategy === `content/${name}`
			? Arr.flatMap(zombie.games, game =>
					Arr.map(getZombieWeaknesses(zombie, game), id => ({ name: "AmmoMod", id, game })),
				)
			: [],
	)

/** Compiles a guide, named as in the last-modified manifest (`main-quests/the-end`). */
export const compileGuide = (source: string, name: string): Guide => {
	const document = Result.getOrThrow(
		MarkdownParser.parseMarkdown(source, {
			islands: GuideIslands,
			inlineIslands: GuideInlineIslands,
		}),
	)

	const { document: converted, carousels } = withImages(document)

	return {
		document: Markdown.encodeDocument(converted),
		carousels,
		headings: headingsOf(document),
		minutesToRead: minutesToRead(document),
		// A guide that isn't committed yet has no date, so it was changed just now.
		lastModified: Option.match(
			Rec.get<string, { readonly lastModified: number }>(lastModified.files, name),
			{
				// oxlint-disable-next-line effecttsgo/global-date -- The build calls this outside an Effect runtime.
				onNone: () => Date.now(),
				onSome: ({ lastModified }) => lastModified,
			},
		),
		tips: tipsFor([...itemsIn(document), ...weaknessesFor(name)]),
	}
}
