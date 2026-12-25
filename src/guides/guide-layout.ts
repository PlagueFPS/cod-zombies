import type { MainQuestDifficulty } from "@/data/maps"
import type { Guide } from "@/guides/guide"
import type { ContentState, TimeRange } from "@/types/data"
import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { Slot } from "@/types/ui"
import type { Html } from "effect/ui/html"
import { cn } from "cn"
import { Option } from "effect"
import { Calendar, Clock } from "lucide"
import { CardImageGlow } from "@/components/cards/card-image-glow"
import { CompletionTime } from "@/components/completion-time"
import { FeaturedImage } from "@/components/featured-image"
import { Dot, GuideEyebrow } from "@/components/guide-eyebrow"
import { Icon } from "@/components/icons/icon"
import { LastUpdated } from "@/components/last-updated"
import { Breadcrumbs, type Crumb } from "@/components/layout/breadcrumbs"
import { DifficultyMeter } from "@/components/meter"
import { ShareButton } from "@/components/share-button"
import { TableOfContents } from "@/guides/table-of-contents"

/** When the guide changed and how long it takes to read, for the row of facts under its title. */
export const ReadingFacts = <M>(h: Html.H<M>, guide: Guide, dotClass: string) => [
	h.div
		.class(cn("flex items-center gap-1"))
		.children(
			Icon(h, Calendar, cn("size-4")),
			LastUpdated(h, { props: { lastModified: guide.lastModified } }),
		),
	Dot(h, { class: dotClass }),
	h.div
		.class(cn("flex items-center gap-1"))
		.children(Icon(h, Clock, cn("size-4")), h.span.children(`${guide.minutesToRead} min read`)),
]

interface GuideLayoutOptions<M> {
	readonly trail: ReadonlyArray<Crumb>
	readonly image: ImagePaths
	readonly imageAlt: string
	readonly title: string
	readonly description: string
	readonly game: string
	/** A side quest's map, after the game. */
	readonly map?: string
	readonly state: Option.Option<ContentState>
	readonly difficulty?: Option.Option<MainQuestDifficulty>
	readonly time?: Option.Option<TimeRange>
	readonly url: string
	readonly guide: Guide
	readonly body: Slot<M>
	readonly neighbors: ReadonlyArray<Slot<M>>
}

export const GuideLayout = <M>(
	h: Html.H<M>,
	{
		trail,
		image,
		imageAlt,
		title,
		description,
		game,
		map,
		state,
		difficulty = Option.none(),
		time = Option.none(),
		url,
		guide,
		body,
		neighbors,
	}: GuideLayoutOptions<M>,
) => {
	const hero = h.div.class(cn("relative mt-16 w-full xl:mt-8")).children(
		h.div
			.class(
				cn(
					"pointer-events-none absolute top-4 right-0 left-0 mx-auto hidden aspect-video w-full max-w-7xl sm:dark:block",
				),
			)
			.children(CardImageGlow(h, { src: image, class: cn("opacity-35 blur-3xl") })),
		h.div.class(cn("relative mx-auto max-w-7xl")).children(
			FeaturedImage(h, {
				image,
				alt: imageAlt,
				width: 1280,
				height: 720,
				sizes: "(max-width: 1280px) 100vw, 1280px",
				loading: "eager",
				fetchPriority: "high",
				class: cn("overflow-hidden xl:rounded-lg"),
			}),
			h.div
				.class(cn("absolute -top-10 left-0 flex w-full justify-center pl-4 xl:pl-0"))
				.children(Breadcrumbs(h, { links: trail })),
		),
	)

	const dotClass = cn("hidden md:block")

	// The quest's own facts lead, with the colored difficulty first, and the page's facts follow.
	const facts = h.div
		.class(cn("flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-3"))
		.children(
			difficulty.pipe(
				Option.map(difficulty => DifficultyMeter(h, { difficulty, class: cn("text-sm") })),
				Option.getOrNull,
			),
			Option.isSome(difficulty) && Dot(h, { class: dotClass }),
			time.pipe(
				Option.map(time => CompletionTime(h, time)),
				Option.getOrNull,
			),
			Option.isSome(time) && Dot(h, { class: dotClass }),
			...ReadingFacts(h, guide, dotClass),
		)

	const header = h.div
		.class(
			cn(
				"relative mt-8 mb-10 flex w-full max-w-7xl flex-col justify-center gap-2 border-b-2 px-4 md:mt-16 md:gap-4 md:px-8 md:pb-6",
			),
		)
		.children(
			h.div
				.class(cn("flex w-full flex-col gap-2 md:gap-3"))
				.children(
					GuideEyebrow(h, { game, map, state }),
					h.h1
						.class(
							cn(
								"text-gradient pb-2 text-3xl font-extrabold md:text-4xl lg:text-5xl dark:dark-text-gradient",
							),
						)
						.children(title),
				),
			// Cards clamp this to three lines, so the guide shows it in full.
			h.p
				.class(cn("-mt-1 text-base text-pretty text-muted-foreground md:-mt-2 md:max-w-2xl"))
				.children(description),
			// Share sits beside the metadata: top right on mobile, end of the row on desktop.
			h.div
				.class(
					cn(
						"mt-4 flex items-start justify-between gap-4 pb-6 text-sm text-muted-foreground md:mt-0 md:items-center md:pb-0",
					),
				)
				.children(facts, ShareButton(h, { props: { url, class: cn("-my-1.5 w-fit md:my-0") } })),
		)

	return h.section.class(cn("-mt-10 flex w-full justify-center xl:mt-0")).children(
		h.div.class(cn("mx-auto flex w-svw flex-col items-center justify-start xl:mx-4")).children(
			h.div.class(cn("flex w-full flex-col xl:flex-row-reverse")).children(
				TableOfContents(h, { props: { headings: guide.headings } }),
				h.article.class(cn("flex w-full min-w-0 flex-col items-center justify-center")).children(
					hero,
					header,
					body,
					// Stacked, Next comes first: it's where a reader most likely goes.
					h.div
						.class(
							cn(
								"mt-8 flex w-full flex-col-reverse items-center justify-center gap-4 xl:flex-row xl:items-stretch",
							),
						)
						.children(...neighbors),
				),
			),
		),
	)
}
