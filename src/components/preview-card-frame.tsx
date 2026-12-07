import type { LinkProps } from "@tanstack/react-router"
import type { ReactNode } from "react"
import { cn } from "cn"
import { Option } from "effect"
import { CardImageGlow } from "@/components/card-image-glow"
import { ComingSoonBadge, NewBadge } from "@/components/custom-badges"
import { CustomLink } from "@/components/custom-link"
import { Card } from "@/components/ui/card"

/** A Coming Soon card is disabled and out of the tab order; New and Coming Soon each get a badge. */
export function getCardState(state: Option.Option<string>) {
	return Option.match(state, {
		onNone: () => ({ disabled: false, tabIndex: 0, stateBadge: null }),
		onSome: state => {
			const isComingSoon = state === "Coming Soon"

			return {
				disabled: isComingSoon,
				tabIndex: isComingSoon ? -1 : 0,
				stateBadge: isComingSoon ? <ComingSoonBadge /> : <NewBadge />,
			}
		},
	})
}

interface PreviewCardFrameProps {
	to: NonNullable<LinkProps["to"]>
	params: NonNullable<LinkProps["params"]>
	"aria-label": string
	state: Option.Option<string>
	/** Badges after the New / Coming Soon badge, top right. */
	badges: ReactNode
	image: string
	glowClassName: string
	className?: string
	/** The card's header: image, title and description. */
	children: ReactNode
}

/** The link, card, badge bar and image glow shared by the quest, relic and bestiary listing cards. */
export function PreviewCardFrame({
	to,
	params,
	"aria-label": ariaLabel,
	state,
	badges,
	image,
	glowClassName,
	className,
	children,
}: PreviewCardFrameProps) {
	const { disabled, tabIndex, stateBadge } = getCardState(state)

	return (
		<article className={cn("h-full", className, { "pointer-events-none": disabled })}>
			<CustomLink
				to={to}
				params={params}
				aria-label={ariaLabel}
				aria-disabled={disabled}
				disabled={disabled}
				tabIndex={tabIndex}
				className="group block h-full outline-none"
			>
				<Card
					className={cn(
						"relative h-full cursor-pointer overflow-hidden shadow-xl transition-transform duration-200 ease-out group-hover:outline-2 group-hover:outline-primary group-focus-visible:outline-2 group-focus-visible:outline-primary motion-reduce:transition-none dark:shadow-none pointer-coarse:group-active:scale-[0.98] motion-safe:pointer-fine:group-hover:-translate-y-1",
						{ "opacity-75 dark:opacity-50": disabled },
					)}
				>
					<div className="absolute top-2 right-2 z-20 flex w-fit flex-wrap items-center justify-end-safe gap-1">
						{stateBadge}
						{badges}
					</div>
					<CardImageGlow src={image} className={glowClassName} />
					{children}
				</Card>
			</CustomLink>
		</article>
	)
}
