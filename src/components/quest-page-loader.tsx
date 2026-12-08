import { Calendar, Clock, Hourglass, Link2Icon } from "lucide-react"
import { Breadcrumbs, type Link } from "@/components/breadcrumbs"
import { Dot } from "@/components/guide-eyebrow"
import ImageLoader from "@/components/image-loader"
import { TableOfContentsLoader } from "@/components/table-of-contents-loader"
import { Skeleton } from "@/components/ui/skeleton"

interface IQuestPageLoader {
	links: Link[]
	mainQuest?: boolean
}

/** The guide header from `QuestGuideLayout`, with skeletons where its text goes. */
export function QuestPageLoader({ mainQuest = false, links }: IQuestPageLoader) {
	return (
		<div aria-busy className="-mt-10 flex w-full justify-center xl:mt-0">
			<div className="mx-auto flex w-svw flex-col items-center justify-start xl:mx-4">
				<div className="flex w-full flex-col-reverse xl:flex-row">
					<div className="flex w-full flex-col items-center justify-center">
						<div className="relative mt-16 w-full xl:mt-8">
							<div className="relative z-20 mx-auto aspect-video w-full max-w-7xl">
								<ImageLoader className="h-full w-full xl:rounded-lg" />
								<div className="absolute -top-10 left-0 z-30 flex w-full justify-center pl-4 xl:pl-0">
									<Breadcrumbs links={links} />
								</div>
							</div>

							<div className="relative z-20 mx-auto mt-8 mb-10 flex max-w-7xl flex-col justify-center gap-2 border-b-2 px-4 md:mt-16 md:gap-4 md:px-8 md:pb-6">
								<div className="flex w-full flex-col gap-2 md:gap-3">
									{/* The eyebrow: game, then the map for a side quest. */}
									<div className="flex h-4 items-center gap-3">
										<Skeleton className="h-3 w-24" />
										{!mainQuest && (
											<>
												<Dot caps />
												<Skeleton className="h-3 w-28" />
											</>
										)}
									</div>
									<Skeleton className="mb-2 h-9 w-2/3 md:h-10 lg:h-12 lg:w-1/2" />
								</div>
								<div className="-mt-1 flex max-w-2xl flex-col gap-2 md:-mt-2">
									<Skeleton className="h-5 w-full" />
									<Skeleton className="h-5 w-2/3" />
								</div>
								<div className="mt-4 flex items-start justify-between gap-4 pb-6 text-sm text-muted-foreground md:mt-0 md:items-center md:pb-0">
									<div className="flex flex-col items-start gap-2 md:flex-row md:items-center md:gap-3">
										<div className="flex items-center gap-1">
											<Calendar aria-hidden className="size-4" />
											<Skeleton className="h-4 w-36" />
										</div>
										<Dot className="hidden md:block" />
										<div className="flex items-center gap-1">
											<Clock aria-hidden className="size-4" />
											<Skeleton className="h-4 w-20" />
										</div>
										{mainQuest && (
											<>
												<Dot className="hidden md:block" />
												<Skeleton className="h-4 w-20" />
												<Dot className="hidden md:block" />
												<div className="flex items-center gap-1">
													<Hourglass aria-hidden className="size-4" />
													<Skeleton className="h-4 w-36" />
												</div>
											</>
										)}
									</div>
									<span className="-my-1.5 flex h-8 items-center gap-1 text-muted-foreground/60 md:my-0">
										<Link2Icon aria-hidden className="size-4" />
										Copy URL
									</span>
								</div>
							</div>
							<Skeleton className="mx-auto h-[150svh] w-full max-w-212 dark:bg-accent/50" />
						</div>
					</div>
					<TableOfContentsLoader />
				</div>
			</div>
		</div>
	)
}
