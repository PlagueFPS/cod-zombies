import type { Heading } from "@/components/table-of-contents"
import { Link } from "@tanstack/react-router"
import { cn } from "cn"
import { Array as Arr, Predicate } from "effect"
import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "react"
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
	const navRef = useRef<HTMLElement>(null)

	// Open on the current section: deep in a long guide it would otherwise be below the fold.
	useEffect(() => {
		if (!open) return

		const frame = requestAnimationFrame(() => {
			const nav = navRef.current
			const current = nav?.querySelector<HTMLElement>("[data-toc-current]")

			if (Predicate.isNullish(nav) || Predicate.isNullish(current)) return

			// The nearest box that actually scrolls, looking no further out than the panel,
			// so only the list moves, never the page behind it.
			const panel = nav.closest<HTMLElement>("[data-slot=collapsible-content]")
			let scroller: HTMLElement | null = current.parentElement

			while (
				Predicate.isNotNullish(scroller) &&
				scroller !== panel &&
				scroller.scrollHeight <= scroller.clientHeight
			) {
				scroller = scroller.parentElement
			}

			if (Predicate.isNullish(scroller) || scroller === panel) return

			const item = current.getBoundingClientRect()
			const box = scroller.getBoundingClientRect()
			scroller.scrollTop += item.top - box.top - box.height / 2 + item.height / 2
		})

		return () => cancelAnimationFrame(frame)
	}, [open])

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
							<nav ref={navRef} className="flex flex-col pb-12">
								<ul className="flex flex-col text-sm">
									{Arr.map(headings, heading => {
										const active = activeHeading === heading.id
										const sub = heading.type !== "h2"

										return (
											<li
												key={`mobile-toc-${heading.id}`}
												// Sub-entries hang off a line on the left, so it's clear which step they belong to.
												className={cn({
													"ml-1.5 border-l": sub,
													"border-primary": sub && active,
												})}
											>
												{/* Real links, like the desktop list, so screen readers can reach and follow them. */}
												<Link
													to="."
													hash={heading.id}
													// Every entry is this page; without the hash, the router marks them all as the current page.
													activeOptions={{ includeHash: true }}
													onClick={() => setOpen(false)}
													data-toc-current={active ? "" : undefined}
													// 44px rows: a comfortable thumb target in a list this long.
													className={cn(
														"flex min-h-11 items-center py-2 font-medium text-foreground/90 transition-colors hover:text-primary",
														{
															"pl-4 text-foreground/70": heading.type === "h3",
															"pl-8 font-normal text-foreground/60": heading.type === "h4",
															"text-primary": active,
														},
													)}
												>
													{heading.text}
												</Link>
											</li>
										)
									})}
								</ul>
							</nav>
						</ScrollArea>
					</RemoveScroll>
				</CollapsibleContent>
			</Collapsible>
		</div>
	)
}
