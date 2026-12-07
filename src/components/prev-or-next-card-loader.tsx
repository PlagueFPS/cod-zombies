import { cn } from "cn"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

interface IPrevOrNextLoader {
	type: "Quest" | "Zombie"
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
	type: "Quest" | "Zombie"
}

/** Matches `PrevOrNextCard`: image strip, game line, title, description, footer. */
function PrevOrNextCardLoader({ prev = false, type }: IPrevOrNextCardLoader) {
	return (
		<div className="flex w-full max-w-xl flex-col overflow-hidden rounded-xl border bg-card">
			<Skeleton className="h-24 w-full rounded-none" />
			<div className="flex flex-col gap-2 p-5">
				<Skeleton className="h-5 w-24" />
				<Skeleton className="h-7 w-1/3" />
				<Skeleton className="h-4 w-full" />
				<Skeleton className="h-4 w-full" />
				<Skeleton className="h-4 w-2/3" />
			</div>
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
