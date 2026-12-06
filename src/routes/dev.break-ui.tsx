/**
 * Dev-only stress page: renders every listing grid with demo data or the worst realistic data.
 * Production builds return 404 from `beforeLoad`, and prerender skips `/dev/*`.
 * Open `/dev/break-ui?data=worst`.
 */
import type {
	EncodedInteractiveMap,
	EncodedMapEntry,
	EncodedRelic,
	EncodedSideQuest,
	EncodedZombie,
} from "@/utils/rsc-wire"
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { Array as Arr, Effect, Option, Schema, String as Str } from "effect"
import { BestiaryGrid } from "@/components/bestiary-grid"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { GridPagination } from "@/components/grid-pagination"
import { GridSection } from "@/components/grid-section"
import { MapsGrid } from "@/components/maps-grid"
import { QuestGrid } from "@/components/quest-grid"
import { RelicGrid } from "@/components/relic-grid"
import { getInteractiveMaps } from "@/data/interactive-map"
import { getMapByKey, getMapsWithMainQuest } from "@/data/maps"
import { getRelics } from "@/data/relics"
import { getSideQuests } from "@/data/side-quests"
import { getZombies } from "@/data/zombies"
import {
	encodeInteractiveMap,
	encodeMap,
	encodeRelic,
	encodeSideQuest,
	encodeZombie,
} from "@/utils/rsc-wire"

const DATASETS = ["demo", "worst", "empty", "one"] as const

type Dataset = (typeof DATASETS)[number]

/** `?data=` picks the fixture; a missing or unknown value falls back to the demo data. */
const SearchSchema = Schema.Struct({
	data: Schema.Literals(DATASETS).pipe(
		Schema.optional,
		Schema.catchDecoding(() => Effect.succeedSome("demo" as const)),
	),
})

const LABELS: Record<Dataset, string> = {
	demo: "Demo data",
	worst: "Worst case",
	empty: "Empty",
	one: "One",
}

interface Fixture {
	mainQuests: EncodedMapEntry[]
	sideQuests: EncodedSideQuest[]
	relics: EncodedRelic[]
	zombies: EncodedZombie[]
	maps: EncodedInteractiveMap[]
	crumbLeaf: string
	totalCount: number
}

/** The longest real map description; every description is unbounded in the registries. */
const LONGEST_MAP_DESCRIPTION =
	"A secluded facility harboring a secretive operation. A colonel determined to achieve his mission no matter the cost. Infiltrate the Soviet complex and extract the lost soul who could lead to Requiem's salvation – or Omega's supremacy. This is the only way."

const demoFixture = (): Fixture => ({
	mainQuests: Arr.map(getMapsWithMainQuest().slice(0, 4), encodeMap),
	sideQuests: Arr.map(getSideQuests().slice(0, 4), encodeSideQuest),
	relics: Arr.map(getRelics().slice(0, 4), encodeRelic),
	zombies: Arr.map(getZombies().slice(0, 4), encodeZombie),
	maps: Arr.map(getInteractiveMaps().slice(0, 3), encodeInteractiveMap),
	crumbLeaf: "Warden",
	totalCount: 40,
})

/**
 * Real registry entries with their strings and optional fields pushed to the worst realistic value.
 * Map and game keys stay real because the cards resolve them through the registries.
 */
const worstFixture = (): Fixture => {
	const [mq1, mq2, mq3, mq4] = Arr.map(getMapsWithMainQuest(), encodeMap)
	const [sq1, sq2, sq3, sq4] = Arr.map(getSideQuests(), encodeSideQuest)
	const [r1, r2, r3, r4] = Arr.map(getRelics(), encodeRelic)
	const zombies = Arr.map(getZombies(), encodeZombie)
	const [m1, m2, m3] = Arr.map(getInteractiveMaps(), encodeInteractiveMap)

	const longestZombie = Arr.reduce(zombies, zombies[0]!, (a, b) =>
		b.description.length > a.description.length ? b : a,
	)

	const aotrt = getMapByKey("attack-of-the-radioactive-thing").pipe(Option.getOrThrow)

	return {
		mainQuests: [
			{
				...mq1!,
				title: aotrt.title,
				image: aotrt.image,
				game: "black-ops-cold-war",
				description: LONGEST_MAP_DESCRIPTION,
				state: "New",
				difficulty: "Very Hard",
				estimatedTimeMins: { min: 600, max: 900 },
			},
			{
				...mq2!,
				title: "IX",
				description: "Free perk.",
				difficulty: null,
				estimatedTimeMins: null,
				state: null,
			},
			{
				...mq3!,
				title: "Zetsubou no Shima: Rituals of the Damned",
				game: "infinite-warfare",
				state: "Coming Soon",
				difficulty: "Very Hard",
				estimatedTimeMins: { min: 95, max: 145 },
			},
			{ ...mq4!, title: "Untergang", difficulty: null, estimatedTimeMins: { min: 1, max: 1 } },
		],
		sideQuests: [
			{
				...sq1!,
				title: "Can You Hear Me? (Come In)",
				map: "attack-of-the-radioactive-thing",
				state: "New",
				description:
					"Learn how to acquire a free Mega Gobblegum, enhancing your game. Follow precise steps involving Widow's Wine, and specific statue interactions to claim your reward.",
			},
			{ ...sq2!, title: "Wolf, Storm, Fire and Void Bow Upgrades", map: "der-eisendrache" },
			{ ...sq3!, title: "Ra", description: "Free perk." },
			{ ...sq4!, state: "Coming Soon", map: "the-beast-from-beyond" },
		],
		relics: [
			{
				...r1!,
				title: "Civil Protector Head",
				state: "New",
				type: "Wicked",
				map: "attack-of-the-radioactive-thing",
				estimatedTimeMins: { min: 600, max: 900 },
			},
			{ ...r2!, title: "Pen", description: "Swaps guns." },
			{ ...r3!, state: "Coming Soon", map: "the-beast-from-beyond" },
			{ ...r4!, title: "Samantha's Drawing of the Origins Robots (Unfinished)" },
		],
		zombies: [
			{ ...longestZombie, state: "New", type: "Boss", maps: ["attack-of-the-radioactive-thing"] },
			{ ...zombies[1]!, title: "Stadtjäger", description: "Boss." },
			{ ...zombies[2]!, title: "Doppelgängerin der Schattenkönigin", state: "Coming Soon" },
			{ ...zombies[3]!, maps: ["the-beast-from-beyond"] },
		],
		maps: [
			{ ...m1!, title: aotrt.title, game: "black-ops-cold-war", state: "Coming Soon" },
			{ ...m2!, title: "IX", state: "New" },
			m3!,
		],
		crumbLeaf: "Wolf, Storm, Fire and Void Bow Upgrades",
		totalCount: 1284,
	}
}

const emptyFixture = (): Fixture => ({
	mainQuests: [],
	sideQuests: [],
	relics: [],
	zombies: [],
	maps: [],
	crumbLeaf: "",
	totalCount: 0,
})

const oneFixture = (): Fixture => {
	const demo = demoFixture()

	return {
		mainQuests: demo.mainQuests.slice(0, 1),
		sideQuests: demo.sideQuests.slice(0, 1),
		relics: demo.relics.slice(0, 1),
		zombies: demo.zombies.slice(0, 1),
		maps: demo.maps.slice(0, 1),
		crumbLeaf: "W",
		totalCount: 1,
	}
}

const FIXTURES: Record<Dataset, () => Fixture> = {
	demo: demoFixture,
	worst: worstFixture,
	empty: emptyFixture,
	one: oneFixture,
}

export const Route = createFileRoute("/dev/break-ui")({
	validateSearch: Schema.toStandardSchemaV1(SearchSchema),
	beforeLoad: () => {
		if (!import.meta.env.DEV) throw notFound()
	},
	head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
	component: BreakUiPage,
})

function BreakUiPage() {
	const { data = "demo" } = Route.useSearch()
	const navigate = useNavigate({ from: "/dev/break-ui" })
	const fixture = FIXTURES[data]()

	return (
		<div className="container mx-auto flex flex-col gap-16 px-4 py-8 pb-32">
			{Str.isNonEmpty(fixture.crumbLeaf) ? (
				<Breadcrumbs
					links={[
						{ href: "/side-quests", title: "Side Quests" },
						{ href: "/side-quests", title: "Black Ops 3" },
						{ href: "/side-quests", title: fixture.crumbLeaf },
					]}
				/>
			) : null}
			<GridSection title="Main Quests">
				<QuestGrid quests={fixture.mainQuests} />
				<GridPagination
					from="/main-quests/"
					page={27}
					totalCount={fixture.totalCount}
					pageSize={24}
				/>
			</GridSection>
			<GridSection title="Side Quests">
				<QuestGrid quests={fixture.sideQuests} />
			</GridSection>
			<GridSection title="Cursed Relics">
				<RelicGrid relics={fixture.relics} />
			</GridSection>
			<GridSection title="Bestiary">
				<BestiaryGrid zombies={fixture.zombies} />
			</GridSection>
			<GridSection title="Interactive Maps">
				<MapsGrid maps={fixture.maps} />
			</GridSection>
			<div
				role="radiogroup"
				aria-label="Fixture"
				className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 gap-0.5 rounded-full bg-secondary p-0.5 font-sans text-xs text-secondary-foreground shadow"
			>
				{Arr.map(DATASETS, d => (
					<button
						key={d}
						type="button"
						role="radio"
						aria-checked={d === data}
						onClick={() => navigate({ search: { data: d }, replace: true })}
						className={cn("rounded-full px-3 py-1 whitespace-nowrap", {
							"bg-background shadow-sm": d === data,
						})}
					>
						{LABELS[d]}
					</button>
				))}
			</div>
		</div>
	)
}
