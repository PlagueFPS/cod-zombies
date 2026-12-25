import type { Content } from "@/routing/find-content"
import { Array as Arr, Option, Record as Rec } from "effect"
import { islandModules } from "@/guides/lazy-islands"
import { AppRoute } from "@/routes"

/** The built files each module that loads on demand needs, by its path from the project root. */
export type CodeFiles = Readonly<Record<string, ReadonlyArray<string>>>

const guidePage = (page: string, records: string) => [page, records, "src/guides/load-guide.ts"]

/** The modules `App.ts` and `find-content.ts` load for each page, besides its guide or map. The page is first. */
export const modulesOf = AppRoute.match({
	Home: () => ["src/pages/home.ts"],
	MainQuests: () => ["src/pages/main-quests.ts"],
	MainQuest: () => guidePage("src/pages/main-quest.ts", "src/data/maps.ts"),
	SideQuests: () => ["src/pages/side-quests.ts"],
	SideQuest: () => guidePage("src/pages/side-quest.ts", "src/data/side-quests.ts"),
	Relics: () => ["src/pages/relics.ts"],
	Relic: () => guidePage("src/pages/relic.ts", "src/data/relics.ts"),
	Bestiary: () => ["src/pages/bestiary.ts"],
	Zombie: () => guidePage("src/pages/zombie/zombie.ts", "src/data/zombies.ts"),
	Maps: () => ["src/pages/maps.ts"],
	Map: () => ["src/pages/map.ts", "src/data/interactive-map.ts"],
	PrivacyPolicy: () =>
		guidePage("src/pages/privacy-policy.ts", "src/content/legal/privacy-policy.md"),
	SubscribeSuccess: () => ["src/pages/newsletter.ts"],
	SubscribeError: () => ["src/pages/newsletter.ts"],
	Unsubscribe: () => ["src/pages/newsletter.ts"],
	UnsubscribeSuccess: () => ["src/pages/newsletter.ts"],
	UnsubscribeError: () => ["src/pages/newsletter.ts"],
	NotFound: () => [],
})

const contentModules = async ({ module, load }: Content) => {
	const loaded = await load()

	return [module, ...("document" in loaded ? islandModules(loaded.document) : [])]
}

/**
 * Starts loading the files once the stylesheet is in. Sooner, they would share a slow connection with
 * it, and the first paint waits for it.
 */
const preload = (files: ReadonlyArray<string>) =>
	`<script>{const s=document.querySelector("link[rel=stylesheet]"),p=()=>setTimeout(()=>{for(const f of "${Arr.join(files, ",")}".split(",")){const l=document.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.fetchPriority="low";l.href="/"+f;document.head.append(l)}});s.sheet?p():s.addEventListener("load",p)}</script>`

/**
 * A script for a page's `<head>` that loads its code while the entry still loads. Without it the
 * browser learns of a page's code when the entry runs, and of its guide's text after that.
 */
export const preloadPageCode = async (
	codeFiles: CodeFiles,
	route: AppRoute,
	content: Option.Option<Content>,
) => {
	// Nothing is bundled in dev.
	if (Rec.isEmptyReadonlyRecord(codeFiles)) return ""

	const modules = [
		"entry",
		...modulesOf(route),
		...(Option.isSome(content) ? await contentModules(content.value) : []),
	]

	const files = Arr.dedupe(
		Arr.flatMap(modules, module =>
			// Fails the build's own drawing of the page, so a module that moves can't go unnoticed.
			Rec.get(codeFiles, module).pipe(
				Option.getOrThrowWith(() => new Error(`The client build has no file for ${module}`)),
			),
		),
	)

	return Arr.isReadonlyArrayEmpty(files) ? "" : preload(files)
}
