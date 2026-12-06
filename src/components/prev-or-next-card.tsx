import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { LinkProps } from "@tanstack/react-router"
import type { ReactNode } from "react"
import { cn } from "cn"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { CardImageGlow } from "@/components/card-image-glow"
import { ComingSoonBadge, NewBadge } from "@/components/custom-badges"
import { CustomLink } from "@/components/custom-link"
import { FeaturedImage } from "@/components/featured-image"

interface PrevOrNextCardProps {
	to: NonNullable<LinkProps["to"]>
	params: NonNullable<LinkProps["params"]>
	title: string
	description: string
	image: ImagePaths
	imageAlt: string
	state: string | null | undefined
	/** Badges after the New / Coming Soon badge. */
	badges: ReactNode
	/** "Map" reads "Previous Map" / "Next Map". */
	noun: string
	prev?: boolean | undefined
	className?: string
	imageClassName?: string
}

/** The previous / next link card at the end of a guide or bestiary entry. */
export function PrevOrNextCard({
	to,
	params,
	title,
	description,
	image,
	imageAlt,
	state,
	badges,
	noun,
	prev = false,
	className,
	imageClassName,
}: PrevOrNextCardProps) {
	const isComingSoon = state === "Coming Soon"

	return (
		<CustomLink
			to={to}
			params={params}
			className={cn(
				"group w-full max-w-sm overflow-hidden rounded-lg border-2 shadow-sm transition-transform duration-200 ease-out hover:outline-2 hover:outline-primary focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none dark:shadow-none pointer-coarse:active:scale-[0.98] motion-safe:pointer-fine:hover:-translate-y-1",
				className,
				{ "pointer-events-none opacity-50": isComingSoon },
			)}
			tabIndex={isComingSoon ? -1 : 0}
			aria-disabled={isComingSoon}
			disabled={isComingSoon}
		>
			<article
				className={cn(
					"relative isolate flex h-full flex-col items-center overflow-clip px-2 py-4 xl:h-48 xl:flex-row",
					{ "xl:flex-row-reverse": prev },
				)}
			>
				<div className="absolute top-2 right-2 z-50 flex w-fit items-center justify-center gap-1">
					{isComingSoon ? <ComingSoonBadge /> : state === "New" ? <NewBadge /> : null}
					{badges}
				</div>
				<CardImageGlow src={image} className="scale-110 opacity-35" />
				<div className="relative z-20 flex h-full w-full max-w-sm items-center justify-center overflow-hidden rounded-lg">
					<FeaturedImage
						featuredImage={image}
						alt={imageAlt}
						width={384}
						height={176}
						sizes="(max-width: 1280px) 320px, 384px"
						className={cn("h-full rounded-lg object-cover", imageClassName)}
					/>
				</div>
				<div className="relative z-20 flex h-full w-full flex-col justify-center gap-2 px-4 pt-4 xl:pt-6">
					<h3
						className={cn(
							"text-xl font-semibold transition-colors group-hover:text-primary group-focus-visible:text-primary",
							{ truncate: title.length > 20 },
						)}
					>
						{title}
					</h3>
					<p className="line-clamp-3 text-sm text-ellipsis">{description}</p>
					<div
						className={cn(
							"mt-auto flex items-center pb-2 transition-colors group-hover:text-primary group-focus-visible:text-primary",
							prev ? "xl:-ml-2" : "xl:-mr-2",
						)}
					>
						{prev ? (
							<>
								<ChevronLeft />
								<span>Previous {noun}</span>
							</>
						) : (
							<>
								<span className="ml-auto">Next {noun}</span>
								<ChevronRight />
							</>
						)}
					</div>
				</div>
			</article>
		</CustomLink>
	)
}
