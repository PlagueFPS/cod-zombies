import type { Heading } from "@/components/table-of-contents"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import { Array as Arr } from "effect"
import { ChevronDown } from "lucide-react"
import { useState } from "react"
import { RemoveScroll } from "@/components/remove-scroll"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"

interface MobileTableOfContentsProps {
	headings: Heading[]
	activeHeading: string
	currentHeading: Heading | undefined
	progress: number
}

export function MobileTableOfContents({
	headings,
	activeHeading,
	currentHeading,
	progress,
}: MobileTableOfContentsProps) {
	const [open, setOpen] = useState(false)

	return (
		<div className="sticky top-16 z-50 w-full bg-background/90 backdrop-blur-xs xl:hidden">
			<Collapsible open={open} onOpenChange={setOpen}>
				<CollapsibleTrigger className="w-full">
					<div className="relative flex w-full flex-col items-center p-3">
						<div className="flex w-full items-center gap-1 overflow-hidden">
							<h3 className="truncate font-bold">{currentHeading?.text || "Introduction"}</h3>
							<ChevronDown
								className={cn(
									"ml-auto size-5 shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none",
									{ "rotate-180": open },
								)}
							/>
						</div>
						<Progress
							value={progress}
							className="absolute right-0 bottom-0 z-50 h-1 w-full rounded-none"
						/>
					</div>
				</CollapsibleTrigger>
				<CollapsibleContent className="flex min-h-svh flex-col gap-4">
					<RemoveScroll enabled={open}>
						<ScrollArea
							className={cn(
								"h-full max-h-[90dvh] min-h-0 overflow-y-auto border-t bg-background px-4 py-4",
								"**:data-[slot=scroll-area-thumb]:bg-scrollbar! **:data-[slot=scroll-area-thumb]:hover:bg-scrollbar-hover! [&_[data-slot=scroll-area-scrollbar][data-orientation=vertical]]:w-2!",
							)}
						>
							<nav className="flex flex-col gap-4 pb-12">
								<ul className="flex max-h-full flex-col gap-3 text-sm font-medium text-foreground/90">
									{Arr.map(headings, heading => (
										<li
											key={`mobile-toc-${heading.id}`}
											className={cn("w-fit transition-colors hover:text-primary", {
												"pl-3 font-medium text-foreground/70": heading.type === "h3",
												"pl-6 font-normal text-foreground/50": heading.type === "h4",
												"text-primary": activeHeading === heading.id,
											})}
										>
											{/* Real links, like the desktop list, so screen readers can reach and follow them. */}
											<Link
												to="."
												hash={heading.id}
												// Every entry is this page; without the hash, the router marks them all as the current page.
												activeOptions={{ includeHash: true }}
												onClick={() => setOpen(false)}
											>
												{heading.text}
											</Link>
										</li>
									))}
								</ul>
							</nav>
						</ScrollArea>
					</RemoveScroll>
				</CollapsibleContent>
			</Collapsible>
		</div>
	)
}
