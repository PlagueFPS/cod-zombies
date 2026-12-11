/**
 * Converts a guide from MDX to Effect UI Markdown, with its components as islands.
 *
 *     bun effect-ui/scripts/mdx-to-md.ts src/content/main-quests/trial-by-ordeal.mdx effect-ui/src/guides/trial-by-ordeal.md
 *
 * It fails on any JSX it doesn't know, so a guide never converts with a component missing.
 */
import { BunRuntime, BunServices } from "@effect/platform-bun"
import { Array as Arr, Effect, FileSystem, Option, String as Str, pipe } from "effect"

interface Island {
	readonly name: string
	/** Each MDX attribute it keeps, by the island attribute it becomes. */
	readonly attrs: Readonly<Record<string, string>>
}

/** Each MDX component, by the island it becomes. */
const islands = new Map<string, Island>([
	["RichImage", { name: "Image", attrs: { image: "src", caption: "caption", alt: "alt" } }],
	["YouTubeEmbed", { name: "YouTube", attrs: { videoLink: "video" } }],
	["ZombieTooltip", { name: "Zombie", attrs: { zombieKey: "id", game: "game" } }],
	["PerkTooltip", { name: "Perk", attrs: { perkKey: "id", game: "game" } }],
	["ElixirTooltip", { name: "Elixir", attrs: { elixirKey: "id" } }],
])

/** The island's directive, `::Name{key="value"}` or `:Name[]{key="value"}`, from the component's attributes. */
const directive = (prefix: string, component: string, source: string): string => {
	const island = islands.get(component)

	if (island === undefined) throw new Error(`No island for <${component}>`)

	// JSX quotes a value either way. Anything else, such as `{expression}`, is left over and fails.
	const attribute = /(\w+)=(?:"([^"]*)"|'([^']*)')/g
	const leftover = Str.trim(Str.replace(attribute, "")(source))

	if (leftover !== "")
		throw new Error(`<${component}> has attributes it can't convert: ${leftover}`)

	const pairs = Arr.map(
		Array.from(Str.matchAll(attribute)(source)),
		([, key = "", double, single]) => {
			const renamed = island.attrs[key]

			if (renamed === undefined)
				throw new Error(`<${component}> has no island attribute for ${key}`)

			return `${renamed}="${double ?? single}"`
		},
	)

	return `${prefix}${island.name}${prefix === ":" ? "[]" : ""}{${Arr.join(pairs, " ")}}`
}

/** Replaces each match of `pattern`, which has two groups, with `f` of them. */
const replaceEach =
	(pattern: RegExp, f: (first: string, second: string) => string) =>
	(source: string): string => {
		const [head, ...rest] = Str.split(pattern)(source)

		return Arr.join(
			[
				head,
				...Arr.map(
					Arr.chunksOf(rest, 3),
					([first, second = "", tail = ""]) => f(first, second) + tail,
				),
			],
			"",
		)
	}

export const convert = (mdx: string): string => {
	const md = pipe(
		mdx,
		// Imports only bring the components into scope.
		Str.replace(/^import .*\n/gm, ""),
		Str.replace(/^\n+/, ""),
		// A carousel is a container island around its images, which lose the JSX indentation.
		Str.replace(/^<CustomCarousel>$/gm, ":::Carousel"),
		Str.replace(/^<\/CustomCarousel>$/gm, ":::"),
		// Block components, which may span lines, sit on a line of their own.
		replaceEach(/^[ \t]*<(RichImage|YouTubeEmbed)\b([^>]*?)\/>/ms, (component, attrs) =>
			directive("::", component, attrs),
		),
		// Inline components: tooltips have no label, and the list wraps its tooltips.
		replaceEach(/<(ZombieTooltip|PerkTooltip|ElixirTooltip)\b([^>]*?)\/>/, (component, attrs) =>
			directive(":", component, attrs),
		),
		Str.replace(/<PerkList>(.*?)<\/PerkList>/g, ":PerkList[$1]"),
	)

	return Option.match(Str.match(/<\/?[A-Z]\w*/)(md), {
		onNone: () => md,
		onSome: ([left]) => {
			throw new Error(`Unconverted JSX: ${left}`)
		},
	})
}

const program = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem
	const [from, to] = process.argv.slice(2)

	if (from === undefined || to === undefined)
		return yield* Effect.die(new Error("Usage: mdx-to-md.ts <guide.mdx> <guide.md>"))

	const mdx = yield* fs.readFileString(from)

	yield* fs.writeFileString(to, convert(mdx))
})

if (import.meta.main) program.pipe(Effect.provide(BunServices.layer), BunRuntime.runMain)
