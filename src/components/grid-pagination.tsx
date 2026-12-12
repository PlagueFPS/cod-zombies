import type { FileRoutesByFullPath } from "@/routeTree.gen"
import { useHotkeys } from "@tanstack/react-hotkeys"
import { useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { Match, Array as Arr } from "effect"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { TooltipShortcut } from "@/components/tooltip-shortcut"
import { Button, buttonVariants } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

interface IGridPagination {
	from: keyof Pick<
		FileRoutesByFullPath,
		"/main-quests/" | "/side-quests/" | "/bestiary/" | "/relics/"
	>
	page: number
	totalCount: number
	pageSize: number
}

/** The three pages shown between the first and the last. */
type Middle = [number, number, number]

const ARROW_KEY_WIDGET_SELECTOR = Arr.join(
	[
		'[role="menu"]',
		'[role="menubar"]',
		'[role="listbox"]',
		'[role="tablist"]',
		'[role="tree"]',
		'[role="grid"]',
		'[role="slider"]',
		'[role="combobox"]',
		'[aria-roledescription="carousel"]',
	],
	", ",
)

const OPEN_DIALOG_SELECTOR =
	'[role="dialog"]:not([hidden]):not([data-closed]), [role="alertdialog"]:not([hidden]):not([data-closed])'

function shouldIgnoreArrowPagination(event: KeyboardEvent) {
	if (event.defaultPrevented) return true

	if (document.querySelector(OPEN_DIALOG_SELECTOR) !== null) return true

	if (event.target instanceof Element && event.target.closest(ARROW_KEY_WIDGET_SELECTOR) !== null) {
		return true
	}

	if (
		document.activeElement instanceof Element &&
		document.activeElement.closest(ARROW_KEY_WIDGET_SELECTOR) !== null
	) {
		return true
	}

	return false
}

export function GridPagination({ from, page, totalCount, pageSize }: IGridPagination) {
	const navigate = useNavigate({ from })
	const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
	const currentPage = Math.min(Math.max(page, 1), totalPages)
	const prevPage = currentPage - 1 < 1 ? 1 : currentPage - 1
	const nextPage = currentPage + 1 > totalPages ? totalPages : currentPage + 1
	const previousDisabled = prevPage === currentPage
	const nextDisabled = nextPage === currentPage || currentPage === totalPages

	const goToPage = (targetPage: number) => {
		void navigate({ search: prev => ({ ...prev, page: targetPage }) })
	}

	useHotkeys([
		{
			hotkey: "ArrowLeft",
			callback: event => {
				if (shouldIgnoreArrowPagination(event)) return
				event.preventDefault()
				goToPage(prevPage)
			},
			options: {
				enabled: totalCount > 0 && !previousDisabled,
				requireReset: true,
				preventDefault: false,
				stopPropagation: false,
			},
		},
		{
			hotkey: "ArrowRight",
			callback: event => {
				if (shouldIgnoreArrowPagination(event)) return
				event.preventDefault()
				goToPage(nextPage)
			},
			options: {
				enabled: totalCount > 0 && !nextDisabled,
				requireReset: true,
				preventDefault: false,
				stopPropagation: false,
			},
		},
	])

	const renderPaginationItems = () => {
		const items: React.JSX.Element[] = []

		const addPageButton = (pageNum: number) => (
			<Button
				key={pageNum}
				size="sm"
				variant="outline"
				aria-current={currentPage === pageNum ? "page" : undefined}
				aria-label={`Page ${pageNum}`}
				onClick={() => navigate({ search: prev => ({ ...prev, page: pageNum }) })}
				className={cn("transition-colors", {
					"text-primary": currentPage === pageNum,
				})}
			>
				{pageNum}
			</Button>
		)

		// A plain span in button styles, not a Button, so it's no tab stop. data-slot keeps the group's joined borders.
		const gap = (side: "start" | "end") => (
			<span
				key={`gap-${side}`}
				aria-hidden
				data-slot="button"
				className={buttonVariants({
					variant: "outline",
					size: "sm",
					className: "pointer-events-none px-2 text-muted-foreground",
				})}
			>
				…
			</span>
		)

		if (totalPages <= 5) {
			for (let i = 1; i <= totalPages; i++) {
				items.push(addPageButton(i))
			}
		} else {
			items.push(addPageButton(1))

			const middlePages = Match.value(currentPage).pipe(
				Match.when(
					page => page <= 3,
					(): Middle => [2, 3, 4],
				),
				Match.when(
					page => page >= totalPages - 2,
					(): Middle => [totalPages - 3, totalPages - 2, totalPages - 1],
				),
				Match.orElse((page): Middle => [page - 1, page, page + 1]),
			)

			// A gap marker wherever pages are skipped, so 4 then 12 doesn't read as neighbors.
			if (middlePages[0] > 2) items.push(gap("start"))
			Arr.forEach(middlePages, pageNum => {
				items.push(addPageButton(pageNum))
			})

			if (middlePages[2] < totalPages - 1) items.push(gap("end"))

			items.push(addPageButton(totalPages))
		}

		return items
	}

	// Nothing to page through.
	if (totalCount === 0) return null

	return (
		<ButtonGroup className="mx-auto">
			<ButtonGroup>
				<Tooltip disabled={previousDisabled}>
					<TooltipTrigger
						render={
							<Button
								variant="outline"
								size="icon-sm"
								aria-label="Previous"
								disabled={previousDisabled}
								aria-disabled={previousDisabled}
								onClick={() => goToPage(prevPage)}
							/>
						}
					>
						<ArrowLeftIcon />
					</TooltipTrigger>
					<TooltipContent>
						<TooltipShortcut label="Previous page" shortcut="ArrowLeft" />
					</TooltipContent>
				</Tooltip>
			</ButtonGroup>
			<ButtonGroup>{renderPaginationItems()}</ButtonGroup>
			<ButtonGroup>
				<Tooltip disabled={nextDisabled}>
					<TooltipTrigger
						render={
							<Button
								variant="outline"
								size="icon-sm"
								aria-label="Next"
								disabled={nextDisabled}
								aria-disabled={nextDisabled}
								onClick={() => goToPage(nextPage)}
							/>
						}
					>
						<ArrowRightIcon />
					</TooltipTrigger>
					<TooltipContent>
						<TooltipShortcut label="Next page" shortcut="ArrowRight" />
					</TooltipContent>
				</Tooltip>
			</ButtonGroup>
		</ButtonGroup>
	)
}
