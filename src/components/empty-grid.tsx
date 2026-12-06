import { Link, useRouterState } from "@tanstack/react-router"
import { Match, String as Str } from "effect"
import { BookIcon, BrainIcon, MapIcon, StoneIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty"

interface EmptyGridProps {
	type: "Quest" | "Zombie" | "Relic" | "Map"
	className?: string
	title?: string
	description?: string
}

export function EmptyGrid({ type, title, description, className }: EmptyGridProps) {
	const hasFilters = useRouterState({ select: s => Str.isNonEmpty(s.location.searchStr) })

	return (
		<Empty className={className}>
			<EmptyHeader>
				<EmptyMedia variant="icon" className="text-primary">
					{Match.value(type).pipe(
						Match.when("Quest", () => <BookIcon />),
						Match.when("Zombie", () => <BrainIcon />),
						Match.when("Relic", () => <StoneIcon />),
						Match.when("Map", () => <MapIcon />),
						Match.exhaustive,
					)}
				</EmptyMedia>
				<EmptyTitle>{title || `No ${type}s Found`}</EmptyTitle>
				<EmptyDescription>
					{description ||
						`No ${Str.toLowerCase(type)}s match the selected filters. Clear the filters or try different ones.`}
				</EmptyDescription>
			</EmptyHeader>
			{hasFilters ? (
				<EmptyContent>
					{/* Same page with no search params: clears every filter, sort and page at once. */}
					<Button
						variant="outline"
						size="sm"
						nativeButton={false}
						render={<Link to="." search={{}} />}
					>
						Clear filters
					</Button>
				</EmptyContent>
			) : null}
		</Empty>
	)
}
