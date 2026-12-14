import { existsSync } from "node:fs"
import { join } from "node:path"
import { Array as Arr, Match, Option, Predicate, String as Str } from "effect"
import { describe, expect, test } from "vite-plus/test"
import { getInteractiveMaps } from "@/data/interactive-map"
import { findMainQuest } from "@/data/maps"
import { findRelic } from "@/data/relics"
import { findSideQuest } from "@/data/side-quests"
import { findZombie } from "@/data/zombies"
import { TipIslands } from "@/guides/vocabulary"
import { AppRoute } from "@/routes"
import { corpus, linksOf } from "@/tests/guides/corpus"
import { isInternalHref } from "@/utils/shared-functions"

type Block = (typeof corpus)[number]["guide"]["document"]["blocks"][number]

describe("the guides", () => {
	test("name only images that exist", () => {
		const missing = Arr.flatMap(corpus, ({ name, guide }) =>
			Arr.flatMap(
				[...Str.matchAll(/"(\/content\/[^"]+)"/g)(JSON.stringify(guide))],
				([, image = ""]) => (existsSync(join("public", image)) ? [] : [`${name}: ${image}`]),
			),
		)

		expect(missing).toEqual([])
	})

	test("give each heading an id of its own", () => {
		const repeated = Arr.flatMap(corpus, ({ name, guide }) => {
			const ids = Arr.map(guide.headings, ({ id }) => id)

			return ids.length === new Set(ids).size ? [] : [name]
		})

		expect(repeated).toEqual([])
	})

	test("never split a sentence before an item it names", () => {
		const startsWithItem = (block: Block) => {
			const [first] = Predicate.isTagged(block, "Paragraph") ? block.content : []

			return first?._tag === "InlineIsland" && first.name in TipIslands
		}

		const splitIn = (blocks: ReadonlyArray<Block>): ReadonlyArray<Block> =>
			Arr.flatMap(blocks, (block, index) => {
				if (Predicate.isTagged(block, "Blockquote")) return splitIn(block.blocks)

				return blocks[index - 1]?._tag === "Paragraph" && startsWithItem(block) ? [block] : []
			})

		const split = Arr.flatMap(corpus, ({ name, guide }) =>
			Arr.map(splitIn(guide.document.blocks), block => `${name}: ${JSON.stringify(block)}`),
		)

		expect(split).toEqual([])
	})

	test("link only to pages and headings that exist", () => {
		const guides = new Map(Arr.map(corpus, ({ name, guide }) => [`content/${name}`, guide]))
		const maps = new Set(Arr.map(getInteractiveMaps(), ({ id }) => `/maps/${id}`))

		/** The guide an address shows, `null` for a page without one, or `undefined` for no page. */
		const guideAt = (path: string) => {
			const route = Option.getOrThrow(AppRoute.resolve(path)).route

			if (maps.has(Str.replace(/\?.*/, "")(path))) return null

			return Match.value(route).pipe(
				Match.tag("MainQuest", ({ params }) => {
					const found = findMainQuest(params)

					return Predicate.isTagged(found, "Found") ? guides.get(found.value.content) : undefined
				}),
				Match.tag("SideQuest", ({ params }) => {
					const found = findSideQuest(params)

					return Predicate.isTagged(found, "Found")
						? guides.get(found.value.quest.content)
						: undefined
				}),
				Match.tag("Relic", ({ params }) => {
					const found = findRelic(params)

					return Predicate.isTagged(found, "Found")
						? guides.get(found.value.relic.content)
						: undefined
				}),
				Match.tag("Zombie", ({ params }) => {
					const found = findZombie(params)

					return Predicate.isTagged(found, "Found")
						? guides.get(found.value.combatStrategy)
						: undefined
				}),
				Match.tag("NotFound", () => undefined),
				Match.orElse(() => null),
			)
		}

		const broken = Arr.flatMap(corpus, entry => {
			const links = Arr.filter(linksOf(entry), href => isInternalHref(href))

			return Arr.flatMap(links, href => {
				const [address, heading] = Str.split("#")(href)
				const guide = address === "" ? entry.guide : guideAt(address)

				const resolves =
					guide !== undefined &&
					(heading === undefined || Arr.some(guide?.headings ?? [], ({ id }) => id === heading))

				return resolves ? [] : [`${entry.name}: ${href}`]
			})
		})

		expect(broken).toEqual([])
	})
})
