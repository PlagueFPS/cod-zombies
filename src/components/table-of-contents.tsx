import { useHotkey } from "@tanstack/react-hotkeys"
import { cn } from "cn"
import { Array as Arr, Predicate } from "effect"
import { ChevronDown, ChevronUp } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { BackToTopButton } from "@/components/back-to-top-button"
import { CustomLink } from "@/components/custom-link"
import { MobileTableOfContents } from "@/components/mobile-table-of-contents"
import { Shortcut } from "@/components/shortcut"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useTableOfContents } from "@/hooks/use-table-of-contents"
import { scrollListToItem } from "@/utils/scroll-list-to-item"

export interface Heading {
	type: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
	text: string
	id: string
}

interface TableOfContentsProps {
	headings: Heading[]
	className?: string
}

export function TableOfContents({ headings, className }: TableOfContentsProps) {
	const { activeHeading, currentHeading, progress } = useTableOfContents(headings, "body")
	const [isExpanded, setIsExpanded] = useState(true)
	const navRef = useRef<HTMLElement>(null)
	const listId = useId()

	useHotkey("Alt+C", () => setIsExpanded(!isExpanded))

	// Long guides outgrow the list: keep the current entry in view as the reader moves on,
	// unless the pointer is over the panel, so it never fights someone scrolling it.
	useEffect(() => {
		if (!isExpanded) return

		const nav = navRef.current
		const panel = nav?.closest("aside")
		const current = nav?.querySelector<HTMLElement>("[data-toc-current]")

		if (Predicate.isNullish(panel) || Predicate.isNullish(current) || panel.matches(":hover"))
			return

		scrollListToItem(current, panel, { onlyIfHidden: true, smooth: true })
	}, [activeHeading, isExpanded])

	return (
		<>
			{/* Both render; CSS picks one at `xl`, so hydration never swaps them and shifts the page. */}
			<aside
				className={cn(
					"sticky top-20 z-40 ml-4 hidden h-fit w-85 shrink-0 bg-transparent px-6 xl:block",
					className,
				)}
			>
				<div className="relative flex flex-col">
					<div className="mt-4 flex flex-col gap-2">
						<div className="flex items-center justify-between text-xs">
							<span className="text-muted-foreground">Guide progress</span>
							<span className="font-medium tabular-nums">{progress}%</span>
						</div>
						<Progress value={progress} className="h-1 w-full" />
					</div>
					<div className="-mx-2.5 mt-4 border-t pt-2">
						<Tooltip>
							<TooltipTrigger
								render={<Button variant="ghost" size="sm" />}
								onClick={() => setIsExpanded(!isExpanded)}
								aria-expanded={isExpanded}
								aria-controls={listId}
								// The ghost variant fills when expanded; this row is a header, so it only fills on hover.
								className="h-auto min-h-8 w-full justify-between py-1.5 aria-expanded:not-hover:bg-transparent hover:dark:bg-input/30"
							>
								<span className="flex min-w-0 flex-col items-start gap-0.5">
									<span className="text-sm font-medium">On this page</span>
									{/* Collapsed, the list can't show where you are, so the header does. */}
									{!isExpanded && (
										<span className="max-w-full truncate text-xs text-primary">
											{currentHeading?.text ?? "Introduction"}
										</span>
									)}
								</span>
								{isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
							</TooltipTrigger>
							<TooltipContent
								sideOffset={5}
								className="z-999 flex items-center justify-center gap-2"
							>
								<Shortcut shortcut="Alt+C" size="sm" variant="ghost" />
								<span>Toggle Expanded</span>
							</TooltipContent>
						</Tooltip>
					</div>
					{/* Collapsed to zero height, so inert keeps its links out of the tab order. */}
					<ScrollArea
						scrollFade
						inert={!isExpanded}
						className={cn(
							// As tall as the screen allows below the sticky header, progress and toggle, leaving room for Scroll to Top.
							"grid max-h-[calc(100svh-17rem)] grid-rows-[1fr] gap-1 transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none",
							{
								"grid-rows-[0fr]": !isExpanded,
							},
						)}
					>
						<nav ref={navRef} id={listId} aria-label="Table of contents">
							<ul className="flex flex-col py-4 text-sm">
								{Arr.map(headings, heading => {
									const active = activeHeading === heading.id
									const sub = heading.type !== "h2"

									return (
										<li
											key={`desktop-toc-${heading.id}`}
											// Sub-entries hang off a line on the left, like the phone list. Rows sit flush so the line is unbroken.
											className={cn({
												"ml-1.5 border-l": sub,
												"border-primary": sub && active,
											})}
										>
											{/* Every entry is this page; without the hash, the router marks them all as the current page. */}
											<CustomLink
												hash={heading.id}
												activeOptions={{ includeHash: true }}
												data-toc-current={active ? "" : undefined}
												className={cn(
													"block py-1.5 font-medium text-foreground/90 transition-colors hover:text-primary",
													{
														"pl-4 text-foreground/70": heading.type === "h3",
														"pl-8 font-normal text-foreground/60": heading.type === "h4",
														"text-primary": active,
													},
												)}
											>
												{heading.text}
											</CustomLink>
										</li>
									)
								})}
							</ul>
						</nav>
					</ScrollArea>
					<div
						className={cn(
							"sticky bottom-0 mt-4 flex w-full items-center justify-center border-t py-4",
							{
								"mt-0 border-none": !isExpanded,
							},
						)}
					>
						<BackToTopButton variant={"outline"} />
					</div>
				</div>
			</aside>
			<MobileTableOfContents
				headings={headings}
				activeHeading={activeHeading}
				currentHeading={currentHeading}
				progress={progress}
			/>
		</>
	)
}
