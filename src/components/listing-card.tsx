import type { ContentState } from "@/types/data"
import type { LinkProps } from "@tanstack/react-router"
import type { ReactNode } from "react"
import { cn } from "cn"
import { Option } from "effect"
import { CardImageGlow } from "@/components/card-image-glow"
import { StatusTag } from "@/components/custom-badges"
import { CustomLink } from "@/components/custom-link"
import { Dot } from "@/components/guide-eyebrow"
import { Card, CardHeader } from "@/components/ui/card"

interface ListingCardProps {
	to: NonNullable<LinkProps["to"]>
	params: NonNullable<LinkProps["params"]>
	state: Option.Option<ContentState>
	/** The game's title, shown above the card title in the brand color. */
	game: string
	/** A map after the game, in the map color, like a guide's game · map line. */
	map?: string | undefined
	/** Image path for the dark-mode glow behind the card. */
	image: string
	/** The card's image. */
	media: ReactNode
	title: ReactNode
	/** Content between the title and the footer. */
	children?: ReactNode
	/** The strip under a divider at the bottom of the card. */
	footer?: ReactNode
	className?: string
}

/**
 * The card shared by the quest and interactive map listings: image, game line with the status tag,
 * title, body and footer. A Coming Soon card dims everything but its status tag and leaves the tab order.
 * The link has no `aria-label`: its name is the card's text, so screen readers hear the game, map, type,
 * weaknesses and status too, not only the title.
 */
export function ListingCard({
	to,
	params,
	state,
	game,
	map,
	image,
	media,
	title,
	children,
	footer,
	className,
}: ListingCardProps) {
	// A Coming Soon card isn't a link yet: it leaves the tab order and ignores the pointer.
	const disabled = Option.contains(state, "Coming Soon")
	const tabIndex = disabled ? -1 : 0
	const dim = disabled ? "opacity-75 dark:opacity-50" : undefined

	return (
		<article className={cn("h-full", className, { "pointer-events-none": disabled })}>
			<CustomLink
				to={to}
				params={params}
				aria-disabled={disabled}
				disabled={disabled}
				tabIndex={tabIndex}
				className="group block h-full outline-none"
			>
				<Card
					className={cn(
						"relative h-full cursor-pointer overflow-hidden shadow-xl transition-transform duration-200 ease-out group-hover:outline-2 group-hover:outline-primary group-focus-visible:outline-2 group-focus-visible:outline-primary motion-reduce:transition-none dark:shadow-none pointer-coarse:group-active:scale-[0.98] motion-safe:pointer-fine:group-hover:-translate-y-1",
						{ "pb-0": Option.isSome(Option.fromNullishOr(footer)) },
					)}
				>
					<CardImageGlow src={image} className={cn("scale-150", dim)} />
					<CardHeader className="flex flex-col gap-3">
						<div className={cn("w-full", dim)}>{media}</div>
						<div className="flex w-full flex-col gap-1">
							<div className="flex min-h-5 w-full min-w-0 items-center gap-2 text-[11px] font-semibold tracking-[0.08em] uppercase">
								<span className={cn("shrink-0 text-brand-700 dark:text-brand-500", dim)}>
									{game}
								</span>
								{map !== undefined && (
									<>
										<Dot caps className={cn("mx-0.5", dim)} />
										<span className={cn("min-w-0 truncate text-map-label", dim)}>{map}</span>
									</>
								)}
								{Option.match(state, {
									onNone: () => null,
									onSome: state => <StatusTag state={state} className="ml-auto shrink-0" />,
								})}
							</div>
							<div className={dim}>{title}</div>
						</div>
						{children && <div className={cn("w-full shrink-0", dim)}>{children}</div>}
					</CardHeader>
					{footer && (
						<div
							className={cn(
								"relative z-20 mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-foreground/10 px-4 py-3 text-xs text-muted-foreground",
								dim,
							)}
						>
							{footer}
						</div>
					)}
				</Card>
			</CustomLink>
		</article>
	)
}
