import type { ContentState } from "@/types/data"
import type { ImagePaths } from "@/types/generated/image-paths.gen"
import type { LinkProps } from "@tanstack/react-router"
import type { ReactNode } from "react"
import { cn } from "cn"
import { Match, Option } from "effect"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { CardImageGlow } from "@/components/card-image-glow"
import { StatusTag } from "@/components/custom-badges"
import { CustomLink } from "@/components/custom-link"
import { FeaturedImage } from "@/components/featured-image"
import { ScrollingDescription } from "@/components/scrolling-description"

interface PrevOrNextCardProps {
	to: NonNullable<LinkProps["to"]>
	params: NonNullable<LinkProps["params"]>
	title: string
	description: string
	image: ImagePaths
	/** Where crops of the image are anchored. */
	imagePosition?: "top" | "center" | undefined
	imageAlt: string
	state: ContentState | null | undefined
	/** The game line above the title. */
	game: string
	/** A side quest's or relic's map, after the game. */
	map?: string | undefined
	/** Facts opposite the link in the footer, such as a difficulty meter. */
	facts?: ReactNode
	/** "Map" reads "Previous Map" / "Next Map". */
	noun: string
	prev?: boolean | undefined
	/**
	 * `strip`: a photo strip across the top, for wide screenshots like maps.
	 * `tile`: compact, with the image on a small tile on the outer edge and the description clamped to two
	 * lines, for item art like relics that a strip would crop.
	 * `portrait`: the image runs down the outer edge for the full height of the body, for square character
	 * art like zombies, whose faces a strip would cut off.
	 */
	variant?: "strip" | "tile" | "portrait"
	className?: string
}

/**
 * The previous / next link card at the end of a guide or bestiary entry: the guide header as a card.
 * An image strip on top, then the game line, title and scrolling description, and a footer with the
 * facts on one side and the link on the outer side. The `tile` and `portrait` variants move the image to the outer edge.
 */
export function PrevOrNextCard({
	to,
	params,
	title,
	description,
	image,
	imagePosition = "top",
	imageAlt,
	state,
	game,
	map,
	facts,
	noun,
	prev = false,
	variant = "strip",
	className,
}: PrevOrNextCardProps) {
	const tag = Option.fromNullishOr(state)
	const isComingSoon = Option.contains(tag, "Coming Soon")
	const dim = isComingSoon ? "opacity-75 dark:opacity-50" : undefined

	const text = (
		<>
			{/*
			 * Game and map wrap like a sentence instead of truncating, so neither is cut off on a phone.
			 * The dot sits on the game's line, and the tag stays at the top right.
			 */}
			<div className="flex min-h-5 w-full items-start gap-2 text-xs leading-5 font-medium">
				<p className={cn("min-w-0 flex-1", dim)}>
					<span className="text-brand-700 dark:text-brand-500">{game}</span>
					{map !== undefined && (
						<>
							{/* A text dot after a no-break space, so it stays at the end of the game's line. */}
							<span aria-hidden className="mx-0.5 text-foreground/35">
								{"\u00A0•"}
							</span>{" "}
							<span className="text-map-label">{map}</span>
						</>
					)}
				</p>
				{Option.match(tag, {
					onNone: () => null,
					onSome: state => <StatusTag state={state} className="ml-auto shrink-0" />,
				})}
			</div>
			<h3
				className={cn(
					"font-semibold tracking-tight",
					variant === "strip" ? "text-xl" : "truncate text-lg",
					dim,
				)}
			>
				{title}
			</h3>
			<div className={cn("text-sm text-muted-foreground", dim)}>
				<ScrollingDescription lines={variant === "tile" ? 2 : 3}>
					{description}
				</ScrollingDescription>
			</div>
		</>
	)

	const media = Match.value(variant).pipe(
		Match.when("strip", () => (
			<>
				<CardImageGlow src={image} className={cn("opacity-20", dim)} />
				<div
					className={cn(
						"relative z-20 h-24 w-full overflow-hidden border-b border-foreground/10",
						dim,
					)}
				>
					<FeaturedImage
						featuredImage={image}
						alt={imageAlt}
						width={576}
						height={96}
						sizes="(max-width: 640px) 100vw, 576px"
						className={cn(
							"aspect-auto size-full object-cover",
							imagePosition === "center" ? "object-center" : "object-top",
						)}
					/>
				</div>
				<div className="relative z-20 flex flex-1 flex-col gap-2 p-5">{text}</div>
			</>
		)),
		Match.when("portrait", () => (
			<div className={cn("relative z-20 flex flex-1", !prev && "flex-row-reverse")}>
				<div
					className={cn(
						"relative w-28 shrink-0 overflow-hidden border-foreground/10 sm:w-32",
						prev ? "border-r" : "border-l",
						dim,
					)}
				>
					<FeaturedImage
						featuredImage={image}
						alt={imageAlt}
						width={256}
						height={256}
						sizes="128px"
						containerClassName="absolute inset-0"
						className={cn(
							"aspect-auto size-full object-cover",
							imagePosition === "center" ? "object-center" : "object-top",
						)}
					/>
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-2 p-4">{text}</div>
			</div>
		)),
		Match.when("tile", () => (
			<div
				className={cn(
					"relative z-20 flex flex-1 items-center gap-4 p-4",
					!prev && "flex-row-reverse",
				)}
			>
				<div
					className={cn(
						"flex size-20 shrink-0 items-center justify-center rounded-lg bg-muted/50",
						dim,
					)}
				>
					<FeaturedImage
						featuredImage={image}
						alt={imageAlt}
						width={272}
						height={272}
						sizes="80px"
						className="size-16 object-contain transition-transform duration-200 ease-out motion-safe:pointer-fine:group-hover:scale-105"
					/>
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-1.5">{text}</div>
			</div>
		)),
		Match.exhaustive,
	)

	return (
		<CustomLink
			to={to}
			params={params}
			className={cn(
				"group relative isolate flex w-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-transform duration-200 ease-out hover:outline-2 hover:outline-primary focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none dark:shadow-none pointer-coarse:active:scale-[0.98] motion-safe:pointer-fine:hover:-translate-y-1",
				variant === "strip" ? "max-w-xl" : "max-w-md",
				className,
				{ "pointer-events-none": isComingSoon },
			)}
			tabIndex={isComingSoon ? -1 : 0}
			aria-disabled={isComingSoon}
			disabled={isComingSoon}
		>
			{media}
			<div
				className={cn(
					"relative z-20 flex min-h-11 items-center justify-between gap-3 border-t border-foreground/10 py-3 text-xs text-muted-foreground",
					// Lines up with the body's padding.
					variant === "strip" ? "px-5" : "px-4",
					!prev && "flex-row-reverse",
					dim,
				)}
			>
				<span className="inline-flex items-center gap-0.5 text-sm font-medium whitespace-nowrap text-foreground transition-colors group-hover:text-primary group-focus-visible:text-primary">
					{prev && <ChevronLeft aria-hidden className="size-4" />}
					{prev ? `Previous ${noun}` : `Next ${noun}`}
					{!prev && <ChevronRight aria-hidden className="size-4" />}
				</span>
				{facts !== undefined && (
					<span className="flex min-w-0 items-center gap-2.5 sm:gap-3">{facts}</span>
				)}
			</div>
		</CustomLink>
	)
}
