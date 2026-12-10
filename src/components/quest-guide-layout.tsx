import type { MainQuestDifficulty } from "@/data/maps"
import type { MdxComponentQueryData, MdxMetaQueryData } from "@/data/queries"
import type { ContentState, TimeRange } from "@/types/data"
import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { ReactNode } from "react"
import { cn } from "cn"
import { Option, Predicate } from "effect"
import { Calendar, Clock } from "lucide-react"
import { Breadcrumbs, type Link } from "@/components/breadcrumbs"
import { CardImageGlow } from "@/components/card-image-glow"
import { CompletionTimeDisplay } from "@/components/completion-time-display"
import { FeaturedImage } from "@/components/featured-image"
import { Dot, GuideEyebrow } from "@/components/guide-eyebrow"
import { LastUpdatedDisplay } from "@/components/last-updated-display"
import { MdxContent } from "@/components/mdx-content"
import { DifficultyMeter } from "@/components/meter"
import { ShareButton } from "@/components/share-button"
import { TableOfContents } from "@/components/table-of-contents"
import richStyles from "@/rich-text.module.css"

interface QuestGuideLayoutProps {
	breadcrumbs: Link[]
	image: ImagePaths
	title: string
	/** Alt text for the hero image; defaults to the title. */
	imageAlt?: string | undefined
	description: string
	/** The game's title, on the line above the guide title. */
	game: string
	/** A side quest's map, after the game. */
	map?: string | undefined
	state: Option.Option<ContentState>
	/** A main quest's difficulty, shown as a meter in the metadata row. */
	difficulty?: Option.Option<MainQuestDifficulty> | undefined
	meta: MdxMetaQueryData
	component: MdxComponentQueryData
	shareUrl: string
	estimatedTime?: TimeRange | null | undefined
	/** The previous / next cards under the guide. */
	children: ReactNode
}

/** The page shell shared by main and side quest guides: hero, title block, MDX body and the cards below it. */
export function QuestGuideLayout({
	breadcrumbs,
	image,
	title,
	imageAlt,
	description,
	game,
	map,
	state,
	difficulty = Option.none(),
	meta,
	component,
	shareUrl,
	estimatedTime,
	children,
}: QuestGuideLayoutProps) {
	return (
		<section className="-mt-10 flex w-full justify-center xl:mt-0">
			<div className="mx-auto flex w-svw flex-col items-center justify-start xl:mx-4">
				<div className="flex w-full flex-col xl:flex-row-reverse">
					<TableOfContents headings={meta.headings} />
					<article className="flex w-full min-w-0 flex-col items-center justify-center">
						<div className="relative mt-16 w-full xl:mt-8">
							<div className="pointer-events-none absolute top-4 right-0 left-0 mx-auto hidden aspect-video w-full max-w-7xl sm:dark:block">
								<CardImageGlow src={image} className="opacity-35 blur-3xl" />
							</div>
							<div className="relative mx-auto max-w-7xl">
								<FeaturedImage
									featuredImage={image}
									alt={imageAlt ?? title}
									width={1280}
									height={720}
									sizes="(max-width: 1280px) 100vw, 1280px"
									loading="eager"
									fetchPriority="high"
									preload
									className="overflow-hidden xl:rounded-lg"
								/>
								<div className="absolute -top-10 left-0 flex w-full justify-center pl-4 xl:pl-0">
									<Breadcrumbs links={breadcrumbs} />
								</div>
							</div>
						</div>
						<div className="relative mt-8 mb-10 flex w-full max-w-7xl flex-col justify-center gap-2 border-b-2 px-4 md:mt-16 md:gap-4 md:px-8 md:pb-6">
							<div className="flex w-full flex-col gap-2 md:gap-3">
								<GuideEyebrow game={game} map={map} state={state} />
								<h2 className="text-gradient pb-2 text-3xl font-extrabold md:text-4xl lg:text-5xl dark:dark-text-gradient">
									{title}
								</h2>
							</div>
							{/* Cards clamp this to three lines, so the guide shows it in full. */}
							<p className="-mt-1 text-base text-pretty text-muted-foreground md:-mt-2 md:max-w-2xl">
								{description}
							</p>
							{/* Share sits beside the metadata: top right on mobile, end of the row on desktop. */}
							<div className="mt-4 flex items-start justify-between gap-4 pb-6 text-sm text-muted-foreground md:mt-0 md:items-center md:pb-0">
								{/* The quest's own facts lead, with the colored difficulty first; the page's facts follow. */}
								<div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-3">
									{Option.match(difficulty, {
										onNone: () => null,
										onSome: difficulty => (
											<>
												<DifficultyMeter difficulty={difficulty} className="text-sm" />
												<Dot className="hidden md:block" />
											</>
										),
									})}
									{Predicate.isNotNullish(estimatedTime) && Predicate.isTruthy(estimatedTime) ? (
										<>
											<CompletionTimeDisplay timeRange={estimatedTime} />
											<Dot className="hidden md:block" />
										</>
									) : null}
									<div className="flex items-center gap-1">
										<Calendar aria-hidden className="size-4" />
										<LastUpdatedDisplay
											lastModified={meta.lastModified}
											lastModifiedFormatted={meta.lastModifiedFormatted}
											lastModifiedRelative={meta.lastModifiedRelative}
										/>
									</div>
									<Dot className="hidden md:block" />
									<div className="flex items-center gap-1">
										<Clock aria-hidden className="size-4" />
										<span>{meta.timeToRead} min read</span>
									</div>
								</div>
								<ShareButton url={shareUrl} className="-my-1.5 w-fit md:my-0" />
							</div>
						</div>
						<div
							id="body"
							className={cn(
								"typeset relative mx-auto w-full max-w-6xl px-4",
								richStyles.body,
								richStyles.guide,
							)}
						>
							<MdxContent Component={component.Component} />
						</div>
						{/* Stacked, Next comes first: it's where a reader most likely goes. */}
						<div className="mt-8 flex w-full flex-col-reverse items-center justify-center gap-4 xl:flex-row xl:items-stretch">
							{children}
						</div>
					</article>
				</div>
			</div>
		</section>
	)
}
