import { cn } from "cn"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

interface IPrevOrNextLoader {
	type: "Quest" | "Zombie" | "Relic"
}

export default function PrevOrNextLoader({ type }: IPrevOrNextLoader) {
	return (
		<>
			<PrevOrNextCardLoader type={type} prev />
			<PrevOrNextCardLoader type={type} />
		</>
	)
}

interface IPrevOrNextCardLoader {
	prev?: boolean
	type: IPrevOrNextLoader["type"]
}

/**
 * Matches `PrevOrNextCard`: image strip, game line, title, description, footer.
 * Relics match its `tile` variant: an image tile beside two lines of description. Zombies match its
 * `portrait` variant: an image column down the outer edge.
 */
function PrevOrNextCardLoader({ prev = false, type }: IPrevOrNextCardLoader) {
	const tile = type === "Relic"
	const portrait = type === "Zombie"

	return (
		<div
			className={cn(
				"flex w-full flex-col overflow-hidden rounded-xl border bg-card",
				tile || portrait ? "max-w-md" : "max-w-xl",
			)}
		>
			{tile ? (
				<div className={cn("flex items-center gap-4 p-4", !prev && "flex-row-reverse")}>
					<Skeleton className="size-20 shrink-0 rounded-lg" />
					<div className="flex min-w-0 flex-1 flex-col gap-1.5">
						<Skeleton className="h-5 w-32" />
						<Skeleton className="h-6 w-1/2" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-2/3" />
					</div>
				</div>
			) : portrait ? (
				<div className={cn("flex", !prev && "flex-row-reverse")}>
					<Skeleton className="w-28 shrink-0 rounded-none sm:w-32" />
					<div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
						<Skeleton className="h-5 w-32" />
						<Skeleton className="h-6 w-1/2" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-2/3" />
					</div>
				</div>
			) : (
				<>
					<Skeleton className="h-24 w-full rounded-none" />
					<div className="flex flex-col gap-2 p-5">
						<Skeleton className="h-5 w-24" />
						<Skeleton className="h-7 w-1/3" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-full" />
						<Skeleton className="h-4 w-2/3" />
					</div>
				</>
			)}
			<div
				className={cn(
					"flex min-h-11 items-center justify-between gap-3 border-t border-foreground/10 px-5 py-3 text-sm font-medium text-muted-foreground",
					!prev && "flex-row-reverse",
				)}
			>
				<span className="inline-flex items-center gap-0.5">
					{prev && <ChevronLeft aria-hidden className="size-4" />}
					{prev ? `Previous ${type}` : `Next ${type}`}
					{!prev && <ChevronRight aria-hidden className="size-4" />}
				</span>
				<Skeleton className="h-4 w-20" />
			</div>
		</div>
	)
}
