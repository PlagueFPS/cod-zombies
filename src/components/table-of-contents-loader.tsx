import { ChevronsRightIcon, ChevronUp } from "lucide-react"
import { BackToTopButton } from "@/components/back-to-top-button"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"

export function TableOfContentsLoader() {
	return (
		<>
			<aside className="sticky top-20 z-40 ml-4 hidden h-fit w-85 shrink-0 rounded-lg px-6 xl:block">
				<div className="flex flex-col">
					<div className="mt-4 flex flex-col gap-2">
						<div className="flex items-center justify-between text-xs">
							<span className="text-muted-foreground">Guide progress</span>
							<span className="font-medium tabular-nums">0%</span>
						</div>
						<Progress value={0} className="h-1" />
					</div>
					<div className="-mx-2.5 mt-4 border-t pt-2">
						<Button
							variant={"ghost"}
							size={"sm"}
							className="h-auto min-h-8 w-full justify-between py-1.5"
							disabled
							aria-disabled
						>
							<span className="text-sm font-medium">On this page</span>
							<ChevronUp className="size-4" />
						</Button>
					</div>
					<ScrollArea className="grid max-h-[calc(100svh-17rem)] grid-rows-[1fr] gap-1 overflow-hidden">
						<ul className="flex flex-col gap-3 overflow-hidden py-4 pl-1 text-sm font-semibold text-foreground/90">
							{Array.from({ length: 15 }, (_, i) => (
								<li key={`toc-loader-${i + 1}`}>
									<Skeleton className="h-6 w-full" />
								</li>
							))}
						</ul>
					</ScrollArea>
				</div>
				<div className="sticky bottom-0 flex w-full items-center justify-center border-t py-4">
					<BackToTopButton disabled aria-disabled className="mt-4" variant={"outline"} />
				</div>
			</aside>
			<MobileTableOfContentsLoader />
		</>
	)
}

const MobileTableOfContentsLoader = () => (
	<div className="sticky top-16 z-30 w-full border-b bg-background/90 p-3 backdrop-blur-sm supports-backdrop-filter:bg-background/60 xl:hidden">
		<div className="flex items-center gap-2">
			<ChevronsRightIcon className="size-5 text-muted-foreground" />
			<h3 className="font-bold text-muted-foreground">Introduction</h3>
		</div>
	</div>
)
