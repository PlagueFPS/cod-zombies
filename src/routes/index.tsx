import { createFileRoute } from "@tanstack/react-router"
import { Array as Arr } from "effect"
import { HeroSection } from "@/components/hero-section"
import {
	BestiarySection,
	MainQuestsSection,
	MapsSection,
	RelicsSection,
	SideQuestsSection,
} from "@/components/home-sections"
import { getInteractiveMapSummaries } from "@/data/server-functions/interactive-maps"
import { HOME_PREVIEW_LIMIT, SITE_DESCRIPTION, SITE_TITLE } from "@/utils/constants"
import {
	encodeInteractiveMap,
	encodeMap,
	encodeRelic,
	encodeSideQuest,
	encodeZombie,
} from "@/utils/rsc-wire"

export const Route = createFileRoute("/")({
	loader: async ({ context }) => {
		const [
			{ getInteractiveMaps },
			{ getMapsWithMainQuest },
			{ getRelics },
			{ getSideQuests },
			{ getZombies },
			mapSummaries,
		] = await Promise.all([
			import("../data/interactive-map"),
			import("../data/maps"),
			import("../data/relics"),
			import("../data/side-quests"),
			import("../data/zombies"),
			getInteractiveMapSummaries(),
		])

		return {
			serverUrl: context.serverUrl,
			mainQuests: Arr.map(Arr.take(getMapsWithMainQuest(), HOME_PREVIEW_LIMIT), encodeMap),
			sideQuests: Arr.map(Arr.take(getSideQuests(), HOME_PREVIEW_LIMIT), encodeSideQuest),
			relics: Arr.map(Arr.take(getRelics(), HOME_PREVIEW_LIMIT), encodeRelic),
			zombies: Arr.map(Arr.take(getZombies(), HOME_PREVIEW_LIMIT), encodeZombie),
			maps: Arr.map(Arr.take(getInteractiveMaps(), HOME_PREVIEW_LIMIT), encodeInteractiveMap),
			mapSummaries,
		}
	},
	head: ({ loaderData }) => ({
		meta: [
			{ property: "og:url", content: loaderData?.serverUrl },
			{ property: "og:image", content: `${loaderData?.serverUrl}/opengraph-image.png` },
			{ property: "og:image:height", content: "1200" },
			{ property: "og:image:width", content: "630" },
			{ property: "og:image:type", content: "image/png" },
			{ property: "og:type", content: "website" },
			{ property: "og:locale", content: "en_US" },
			{ property: "og:site_name", content: SITE_TITLE },
			{ property: "og:email", content: "contact@codzombiesguides.com" },
			{ property: "twitter:title", content: SITE_TITLE },
			{ property: "twitter:description", content: SITE_DESCRIPTION },
			{ property: "twitter:card", content: "summary_large_image" },
			{ property: "twitter:image", content: `${loaderData?.serverUrl}/opengraph-image.png` },
		],
		links: [{ rel: "canonical", href: loaderData?.serverUrl }],
	}),
	component: Home,
	staleTime: Infinity,
})

function Home() {
	const { mainQuests, sideQuests, relics, zombies, maps, mapSummaries } = Route.useLoaderData()

	return (
		<div className="container flex flex-col items-center justify-center gap-12">
			<HeroSection />
			<section className="my-8 flex w-full max-w-6xl flex-col gap-12">
				<MainQuestsSection quests={mainQuests} />
				<SideQuestsSection quests={sideQuests} />
				<RelicsSection relics={relics} />
				<BestiarySection zombies={zombies} />
				<MapsSection maps={maps} summaries={mapSummaries} />
			</section>
		</div>
	)
}
