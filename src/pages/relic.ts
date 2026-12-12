import type { Guide } from "@/guides/guide"
import type { Html } from "effect/ui/html"
import { Option } from "effect"
import { Clock } from "lucide"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { CompletionTime } from "@/components/completion-time"
import { FeaturedImage } from "@/components/featured-image"
import { Dot, GuideEyebrow } from "@/components/guide-eyebrow"
import { Icon } from "@/components/icon"
import { RelicTypeLabel } from "@/components/meter"
import { PrevOrNextCard } from "@/components/prev-or-next-card"
import { ShareButton } from "@/components/share-button"
import { getGameByKey } from "@/data/games"
import { getMapByKey } from "@/data/maps"
import { getAdjacentRelics, getRelicByKey, type Relic } from "@/data/relics"
import { guideBody } from "@/guides/guide-body"
import { ReadingFacts } from "@/guides/guide-layout"
import { loadGuide } from "@/guides/load-guide"
import { Callout } from "@/guides/prose"
import { TableOfContents } from "@/guides/table-of-contents"
import { pageHead } from "@/page-head"
import { missingPage, staticPage } from "@/pages/static-page"
import { AppRoute } from "@/routes"
import { SITE_ORIGIN } from "@/utils/constants"
import { opengraphImagePath } from "@/utils/opengraph-image-url"
import { capitalize, formatEstimatedTimeMidpoint } from "@/utils/shared-functions"

const guides = import.meta.glob<Guide>("../content/relics/*.md", { import: "default" })

const placeOf = (relic: Relic) => {
	const map = getMapByKey(relic.map).pipe(Option.getOrThrow)
	const game = getGameByKey(map.game).pipe(Option.getOrThrow)

	return {
		map,
		game,
		path: AppRoute.Relic.href({ params: { gameId: game.id, relicId: relic.id } }),
	}
}

const NeighborCard = <M>(h: Html.H<M>, relic: Relic, direction: "previous" | "next") => {
	const { map, game, path } = placeOf(relic)

	return PrevOrNextCard(h, {
		href: path,
		title: relic.title,
		description: relic.description,
		image: relic.image,
		imageAlt: `${relic.title} image`,
		state: relic.state,
		game: game.title,
		map: map.title,
		facts: [
			RelicTypeLabel(h, { type: relic.type }),
			h.span
				.class("inline-flex items-center gap-1.5 font-medium whitespace-nowrap tabular-nums")
				.children(Icon(h, Clock, "size-3.5"), formatEstimatedTimeMidpoint(relic.estimatedTimeMins)),
		],
		noun: "Relic",
		direction,
		variant: "tile",
	})
}

type Params = Extract<AppRoute, { readonly _tag: "Relic" }>["params"]

const relicPage = (relic: Relic, guide: Guide) => {
	const { map, game, path } = placeOf(relic)
	const { prev, next } = getAdjacentRelics(relic.id)

	const Body = guideBody(guide, {
		class: "max-w-none",
		intro: h => Callout(h, h.span.children(h.b.children("Effect:"), ` ${relic.description}`)),
	})

	const dotClass = "hidden sm:block"

	return staticPage({
		name: "RelicPage",
		head: pageHead({
			title: `${relic.title} Relic Guide`,
			description: `Learn how to unlock the ${relic.type} ${relic.title} relic with the effect: ${relic.description}`,
			path,
			image: Option.getOrUndefined(opengraphImagePath("relics", relic.id)),
		}),
		view: h => {
			const header = h.header
				.class(
					"relative mx-4 mt-16 max-w-4xl space-y-6 border-b pb-8 text-center lg:mx-auto xl:mt-0",
				)
				.children(
					h.div.class("mx-auto size-64 rounded-lg bg-muted dark:bg-accent/30").children(
						FeaturedImage(h, {
							image: relic.image,
							alt: relic.title,
							width: 256,
							height: 256,
							sizes: "256px",
							loading: "eager",
							fetchPriority: "high",
							class: "object-cover",
						}),
					),
					h.div.class("absolute -top-10 left-0 flex w-full justify-center pl-4 xl:pl-0").children(
						Breadcrumbs(h, {
							links: [
								{ title: "Relics", href: "/relics" },
								{ title: relic.title, href: path },
							],
						}),
					),
					h.div.class("space-y-4").children(
						GuideEyebrow(h, {
							game: game.title,
							map: map.title,
							state: relic.state,
							align: "center",
						}),
						h.h1
							.class(
								"text-gradient pb-1 text-4xl font-extrabold text-balance md:text-5xl dark:dark-text-gradient",
							)
							.children(relic.title),
						h.div
							.class(
								"flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-2 text-sm text-muted-foreground sm:gap-x-3",
							)
							.children(
								RelicTypeLabel(h, { type: relic.type, class: "text-sm" }),
								Dot(h, { class: dotClass }),
								CompletionTime(h, relic.estimatedTimeMins),
								Dot(h, { class: dotClass }),
								...ReadingFacts(h, guide, dotClass),
								Dot(h, { class: dotClass }),
								ShareButton(h, { props: { url: `${SITE_ORIGIN}${path}`, class: "w-fit" } }),
							),
					),
				)

			return h.section.class("mx-auto -mt-10 md:py-12 xl:mt-0").children(
				h.div.class("flex w-full flex-col xl:flex-row-reverse").children(
					TableOfContents(h, { props: { headings: guide.headings, class: "m-0 -mt-10" } }),
					// Wide enough for images to break out of the prose.
					h.article.class("mx-auto w-full max-w-6xl min-w-0 space-y-8").children(
						header,
						Body(h, {}),
						// Stacked, Next comes first, as on the guides.
						h.div
							.class(
								"mx-auto mt-8 flex w-full max-w-4xl flex-col-reverse items-center justify-center gap-4 px-4 sm:flex-row sm:items-stretch",
							)
							.children(
								Option.getOrNull(Option.map(prev, relic => NeighborCard(h, relic, "previous"))),
								Option.getOrNull(Option.map(next, relic => NeighborCard(h, relic, "next"))),
							),
					),
				),
			)
		},
	})
}

export const loadRelicPage = ({ gameId, relicId }: Params) =>
	getRelicByKey(relicId).pipe(
		Option.filter(({ state }) => !Option.contains(state, "Coming Soon")),
		Option.match({
			onNone: () =>
				Promise.resolve(
					missingPage({
						resource: "Relic",
						id: relicId,
						listings: [
							{ title: "Relics", href: "/relics" },
							{ title: capitalize(gameId), href: "/relics" },
						],
					}),
				),
			onSome: relic => loadGuide(guides, relic.content).then(guide => relicPage(relic, guide)),
		}),
	)
